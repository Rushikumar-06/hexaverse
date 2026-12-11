import { isValidObjectId } from 'mongoose';
import { Pager } from '@/components/public/Pager';
import { House, Sport } from '@/models';
import { formatKolkata } from '@/lib/time';
import { CATEGORIES, ROUNDS } from '@/lib/utils';
import type { Actor } from '@/services/guard';
import { LOG_KEEP_DAYS, listVolunteerLogs } from '@/services/users';
import { DeleteOldLogs } from './DeleteOldLogs';

const FIELDS: Record<string, string> = {
  status: 'Status', winnerHouseId: 'Winner', house1Id: 'House 1', house2Id: 'House 2',
  scheduledAt: 'Time', sportId: 'Sport', category: 'Category', round: 'Round',
};
type Obj = Record<string, unknown>;

/** Every change volunteers made, newest first, for the Volunteers page of both admin roles. */
export async function VolunteerLogSection({ actor, page, path, eventName }: { actor: Actor; page: number; path: string; eventName: Map<string, string> }) {
  const log = await listVolunteerLogs(actor, { page });
  // Names for the ids the entries mention (deleted ones fall back to "deleted").
  const ids = log.items.flatMap((l) => [l.before, l.after].flatMap((v) => Object.values((v ?? {}) as Obj))).filter((v): v is string => typeof v === 'string' && isValidObjectId(v));
  const [houses, sports] = await Promise.all([
    House.find({ _id: { $in: ids } }).select('name').lean(),
    Sport.find({ _id: { $in: ids } }).select('name').lean(),
  ]);
  const name = new Map([...houses, ...sports].map((d) => [String(d._id), d.name]));
  const show = (k: string, v: unknown): string => {
    if (v == null) return '—';
    if (k.endsWith('Id')) return name.get(String(v)) ?? 'deleted';
    if (k === 'scheduledAt') return formatKolkata(v as string);
    if (k === 'category') return CATEGORIES[v as keyof typeof CATEGORIES] ?? String(v);
    if (k === 'round') return ROUNDS[v as keyof typeof ROUNDS] ?? String(v);
    return String(v);
  };
  const describe = (l: (typeof log.items)[number]): string[] => {
    const [b, a] = [(l.before ?? {}) as Obj, (l.after ?? {}) as Obj];
    if (l.action === 'points.post') {
      const n = Number(a.amount);
      return [`${n > 0 ? `+${n}` : `−${-n}`} points to ${show('houseId', a.houseId)} (total ${a.balanceAfter}): ${a.reason}`];
    }
    const changes = Object.keys(FIELDS).filter((k) => show(k, b[k]) !== show(k, a[k])).map((k) => `${FIELDS[k]}: ${show(k, b[k])} → ${show(k, a[k])}`);
    return [`Match ${show('house1Id', a.house1Id)} vs ${show('house2Id', a.house2Id)}`, ...(changes.length ? changes : ['Saved with no changes'])];
  };

  return (
    <section aria-labelledby="log" className="mt-10 min-w-0">
      <h2 id="log" className="display mb-1 text-2xl">Activity log <span className="font-sans text-base font-semibold text-muted">({log.total})</span></h2>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">Every match update and points entry made by a volunteer. Entries can’t be edited, and can be deleted only once they are {LOG_KEEP_DAYS} days old.</p>
        {log.deletable > 0 && <DeleteOldLogs count={log.deletable} days={LOG_KEEP_DAYS} />}
      </div>
      {log.items.length === 0 ? (
        <p className="rounded-lg border border-dashed border-white/15 bg-surface p-5 text-muted sm:p-8 sm:text-center">No volunteer changes yet.</p>
      ) : (
        <ul data-testid="volunteer-log" className="divide-y divide-white/8 overflow-hidden rounded-lg bg-surface ring-1 ring-white/8">
          {log.items.map((l) => {
            const [head, ...rest] = describe(l);
            return (
              <li key={String(l._id)} className="grid gap-1 px-4 py-4 text-sm sm:px-5">
                <p className="font-semibold wrap-anywhere">{head}</p>
                {rest.length > 0 && <ul className="grid gap-0.5">{rest.map((c) => <li key={c} className="wrap-anywhere">{c}</li>)}</ul>}
                <p className="text-muted">{formatKolkata(l.createdAt as Date)} · {l.userName} · {eventName.get(String(l.eventId)) ?? 'Deleted event'}</p>
              </li>
            );
          })}
        </ul>
      )}
      <Pager path={path} query={{}} page={log.page} pageSize={log.pageSize} total={log.total} />
    </section>
  );
}
