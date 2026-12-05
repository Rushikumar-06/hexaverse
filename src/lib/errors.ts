import 'server-only';
import { ZodError } from 'zod';
import { env } from './env';

export class AppError extends Error {
  constructor(
    public status: 400 | 401 | 403 | 404 | 409 | 429,
    message: string,
  ) {
    super(message);
  }
}

const json = (body: unknown, status = 200) => Response.json(body, { status });

/** Wraps a Route Handler: JSON result, error→status mapping, Origin check (CSRF) on non-GET. */
export function route<C>(handler: (req: Request, ctx: C) => Promise<unknown>) {
  return async (req: Request, ctx: C): Promise<Response> => {
    try {
      if (req.method !== 'GET' && req.method !== 'HEAD' && req.headers.get('origin') !== new URL(env().APP_ORIGIN).origin) {
        return json({ error: 'Forbidden' }, 403);
      }
      return json((await handler(req, ctx)) ?? null);
    } catch (e) {
      if (e instanceof AppError) return json({ error: e.message }, e.status);
      if (e instanceof ZodError) return json({ error: 'Invalid input', issues: e.issues }, 400);
      if ((e as { code?: unknown })?.code === 11000) return json({ error: 'Already exists' }, 409);
      console.error(e);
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
