import 'server-only';
import { ZodError } from 'zod';
import { env } from './env';
import { invalidate, tagsForWrite } from './invalidate';

export class AppError extends Error {
  constructor(
    public status: 400 | 401 | 403 | 404 | 409 | 411 | 429,
    message: string,
  ) {
    super(message);
  }
}

const json = (body: unknown, status = 200) => Response.json(body, { status });

/** APP_ORIGIN, plus this deployment's own Vercel URLs so preview deployments can write. */
const allowedOrigins = () =>
  [env().APP_ORIGIN, process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
    .filter(Boolean)
    .map((u) => new URL(u!.includes('://') ? u! : `https://${u}`).origin);

/** Wraps a Route Handler: JSON result, error→status mapping, Origin check (CSRF) on non-GET. */
export function route<C>(handler: (req: Request, ctx: C) => Promise<unknown>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    const write = req.method !== 'GET' && req.method !== 'HEAD';
    if (write && !allowedOrigins().includes(req.headers.get('origin') ?? '')) return json({ error: 'Forbidden' }, 403);
    const tags = write ? tagsForWrite(new URL(req.url).pathname) : [];
    try {
      const result = await handler(req, ctx);
      // After commit. A failed purge is a 500 so the admin sees it (the write itself stays committed).
      invalidate(tags);
      return json(result ?? null);
    } catch (e) {
      if (e instanceof AppError) return json({ error: e.message }, e.status);
      if (e instanceof ZodError) return json({ error: 'Invalid input', issues: e.issues }, 400);
      if ((e as { code?: unknown })?.code === 11000) return json({ error: 'Already exists' }, 409);
      console.error(e);
      // Unexpected failure, possibly after part of the work committed (e.g. a deletion's cleanup): purge anyway.
      // Rejected requests (4xx above) committed nothing and must not let anyone flush the cache.
      try {
        invalidate(tags);
      } catch (err) {
        console.error('cache purge failed', err);
      }
      return json({ error: 'Internal error' }, 500);
    }
  };
}

export const readJson = (req: Request): Promise<unknown> =>
  req.json().catch(() => {
    throw new AppError(400, 'Invalid JSON body');
  });

/** For `.catch()` on writes: duplicate-key → 409 with a readable message. */
export const onDuplicate = (message: string) => (e: unknown): never => {
  if ((e as { code?: number })?.code === 11000) throw new AppError(409, message);
  throw e;
};
