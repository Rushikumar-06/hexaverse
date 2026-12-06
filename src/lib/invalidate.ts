import 'server-only';
import { revalidateTag, unstable_cache } from 'next/cache';
import { after } from 'next/server';

/*
 * Public read cache. Two tag kinds:
 *  - PUBLIC_TAG: branch list, branch pages and the event lookup every event page starts with
 *    (so publish/unpublish/delete/edit of a branch or event hides or shows it at once).
 *  - eventTag(id): everything inside one event (matches, houses, sports, standings, news).
 * ponytail: per-event purge; finer tags only if k6 shows need.
 */
export const PUBLIC_TAG = 'public';
export const SAFETY_TTL_SEC = 300;
export const eventTag = (eventId: string) => `event:${eventId}`;

/**
 * Cache `fn` across requests under `tag(firstArg)`; all args are part of the key.
 * Results go through JSON: ObjectIds become strings and Dates become ISO strings.
 */
export function cached<A extends unknown[], R>(name: string, tag: (first: NoInfer<A>[0]) => string, fn: (...a: A) => Promise<R>) {
  // revalidate is only a safety net for writes that bypass the app (scripts, mongosh); admin writes purge at once.
  // The deployment id keeps each deploy's entries separate (unstable_cache otherwise outlives deploys).
  return (...a: A): Promise<R> =>
    unstable_cache(fn, [name, process.env.VERCEL_DEPLOYMENT_ID ?? ''], { tags: [tag(a[0])], revalidate: SAFETY_TTL_SEC })(...a);
}

/** Tags a successful admin write purges, read from its URL (/api/admin/branches/:b[/events/:e[/...]]). */
export function tagsForWrite(pathname: string): string[] {
  const p = pathname.split('/'); // ['', 'api', 'admin', 'branches', b, 'events', e, ...]
  if (p[1] !== 'api' || p[2] !== 'admin' || p[3] !== 'branches') return [];
  const eventId = p[5] === 'events' ? p[6] : undefined;
  if (!eventId) return [PUBLIC_TAG]; // branch create/edit/delete, branch media, event create
  // The event itself (edit, publish, delete) also changes branch pages and the event lookup.
  return p.length <= 7 ? [PUBLIC_TAG, eventTag(eventId)] : [eventTag(eventId)];
}

export const REPURGE_MS = 5000;

/**
 * Called after the write committed. Expire at once: the next visitor gets fresh data, never stale.
 * A visitor whose read started before the commit stores its (old) result after this purge, so purge
 * again once such in-flight reads have finished.
 * ponytail: fixed 5 s re-purge; a per-event version in the cache key if renders ever take longer.
 */
export function invalidate(tags: string[]): void {
  if (!tags.length) return;
  const purge = () => {
    for (const t of tags) revalidateTag(t, { expire: 0 });
  };
  purge();
  after(() => new Promise<void>((done) => setTimeout(() => (purge(), done()), REPURGE_MS)));
}
