import Link from 'next/link';
import { ChevronDown, SlidersHorizontal, Trophy } from 'lucide-react';
import { cn } from 'cn';
import { buttonVariants } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { selectClass } from '../FormField';
import { getEventForAdmin } from '@/services/events';
import { listHouses } from '@/services/houses';
import { listSports } from '@/services/sports';
import { listMatchesAdmin, matchFilters } from '@/services/matches';
import { getLeaderboard, listPoints } from '@/services/points';
import { formatDay, formatKolkata, toKolkataDate } from '@/lib/time';
import { CATEGORIES, ROUNDS, slotName } from '@/lib/utils';
import { SportIcon } from '@/components/fest/SportIcon';
import { LiveDot } from '@/components/fest/motion';
import { HouseName, StatusBadge } from './bits';
import { DeleteButton } from './DeleteButton';
import { MatchForm, type MatchRefs } from './MatchForm';
import { PointsForm } from './PointsForm';
import type { SectionProps } from './MasterSections';

const id = (d: { _id: unknown }) => String(d._id);
type Search = Record<string, string | string[] | undefined>;

export async function MatchesSection({ actor, branchId, eventId, api, search, path }: SectionProps & { search: Search; path: string }) {
  const raw = Object.fromEntries(Object.entries(search).filter(([k, v]) => typeof v === 'string' && v && k in matchFilters.shape)) as Record<string, string>;
  const parsed = matchFilters.safeParse(raw);
  const filters = parsed.success ? parsed.data : {};
  const [ev, houses, sports, matches] = await Promise.all([
    getEventForAdmin(actor, branchId, eventId), listHouses(actor, branchId, eventId), listSports(actor, branchId, eventId),
    listMatchesAdmin(actor, branchId, eventId, filters),
  ]);
  const refs: MatchRefs = {
    houses: houses.map((h) => ({ id: id(h), name: h.name })), sports: sports.map((s) => ({ id: id(s), name: s.name })),
    startDate: ev.startDate, endDate: ev.endDate,
  };
  const house = new Map(houses.map((h) => [id(h), h]));
  const name = (m: Map<string, { name: string }>, k: unknown) => (k ? m.get(String(k))?.name : undefined);
  const sportM = new Map(sports.map((s) => [id(s), s]));
  const filtered = Object.keys(filters).length > 0;
  const extra = Object.keys(filters).filter((k) => k !== 'status').length; // filters beyond the status chips
  const chipHref = (status?: string) => {
    const q = new URLSearchParams(Object.entries(raw).filter(([k]) => k !== 'status'));
    if (status) q.set('status', status);
    return q.size ? `${path}/matches?${q}` : `${path}/matches`;
  };
  const CHIPS = [[undefined, 'All'], ['ongoing', 'Live'], ['upcoming', 'Upcoming'], ['completed', 'Done'], ['postponed', 'Postponed'], ['cancelled', 'Cancelled']] as const;
  const ready = houses.length >= 2 && sports.length >= 1;

  const views = matches.map((m) => {
    const [h1, h2] = [house.get(String(m.house1Id)), house.get(String(m.house2Id))];
    const label = `${h1?.name ?? 'TBD'} vs ${h2?.name ?? 'TBD'}`;
    const won = (hid: unknown) => m.winnerHouseId != null && String(m.winnerHouseId) === String(hid);
    const side = (h: typeof h1, hid: unknown) => (
      <span className={won(hid) ? 'font-bold' : undefined}>
        {h ? <HouseName name={h.name} colour={h.colour} /> : <span className="text-muted">TBD</span>}
        {won(hid) && <><Trophy aria-hidden className="ml-1.5 inline size-4 text-gold" /><span className="sr-only"> (winner)</span></>}
      </span>
    );
    const date = toKolkataDate(m.scheduledAt);
    return {
      key: id(m), when: formatDay(date), status: m.status,
      sport: name(sportM, m.sportId), sub: [m.category && CATEGORIES[m.category], m.slot ? slotName(m.slot) : m.round && ROUNDS[m.round]].filter(Boolean).join(' · '),
      sides: <div className="grid gap-1">{side(h1, m.house1Id)}<span className="text-xs text-muted">vs</span>{side(h2, m.house2Id)}</div>,
      actions: (
        <>
          <MatchForm endpoint={`${api}/matches`} refs={refs} label={label} match={{
            id: id(m), revision: m.revision, sportId: String(m.sportId), category: m.category ?? null, round: m.round ?? null,
            house1Id: m.house1Id ? String(m.house1Id) : '', house2Id: m.house2Id ? String(m.house2Id) : '', date,
            winnerHouseId: m.winnerHouseId ? String(m.winnerHouseId) : null, status: m.status,
            slot: m.slot ?? null, fed1: m.src1?.take ?? null, fed2: m.src2?.take ?? null,
          }} />
          {!m.slot && <DeleteButton endpoint={`${api}/matches/${id(m)}`} name={label} confirmLabel="Delete match"
            description={`This permanently deletes the ${name(sportM, m.sportId)} match ${label} on ${formatDay(date)}. Points already posted stay as they are.`} />}
        </>
      ),
    };
  });

  const select = (key: string, label: string, opts: { value: string; label: string }[]) => (
    <label className="grid gap-1 text-sm font-semibold">
      {label}
      <select name={key} defaultValue={raw[key] ?? ''} className={selectClass}>
        <option value="">All</option>
        {opts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
      {!ready && (
        <p className="rounded-lg border border-gold/40 bg-gold/10 p-4">
          A match needs at least two houses and one sport. Add them under{' '}
          <Link href={`${path}/houses`} className="font-semibold text-gold underline underline-offset-4">Houses</Link> and{' '}
          <Link href={`${path}/sports`} className="font-semibold text-gold underline underline-offset-4">Sports</Link> first.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Match status" className="-mx-1 flex max-w-full gap-1.5 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
          {CHIPS.map(([st, label]) => {
            const on = (raw.status ?? undefined) === st;
            return (
              <Link
                key={label}
                href={chipHref(st)}
                aria-current={on ? 'true' : undefined}
                className={cn(
                  'tap inline-flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-bold',
                  on ? 'bg-gold text-on-gold' : 'bg-raised text-white hover:bg-[#203670]',
                )}
              >
                {st === 'ongoing' && <LiveDot className={on ? 'text-on-gold' : 'text-gold'} />}
                {label}
              </Link>
            );
          })}
        </nav>
        {ready && <MatchForm endpoint={`${api}/matches`} refs={refs} label="match" />}
      </div>

      <details open={extra > 0 || undefined} className="group rounded-lg bg-surface ring-1 ring-white/8 overflow-hidden">
        <summary className="flex h-12 cursor-pointer list-none items-center gap-2 px-4 text-sm font-semibold [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal aria-hidden className="size-4" />
          More filters
          {extra > 0 && <span className="rounded-full bg-gold px-2 text-xs font-bold text-on-gold">{extra} on</span>}
          <ChevronDown aria-hidden className="ml-auto size-4 transition-transform duration-200 group-open:rotate-180" />
        </summary>
        <form method="get" className="grid min-w-0 grid-cols-2 gap-3 border-t border-white/8 p-4 sm:grid-cols-3 lg:grid-cols-6 lg:items-end" aria-label="Filter matches">
          {select('sportId', 'Sport', refs.sports.map((s) => ({ value: s.id, label: s.name })))}
          {select('category', 'Category', Object.entries(CATEGORIES).map(([value, label]) => ({ value, label })))}
          {select('round', 'Round', Object.entries(ROUNDS).map(([value, label]) => ({ value, label })))}
          {select('houseId', 'House', refs.houses.map((h) => ({ value: h.id, label: h.name })))}
          {select('status', 'Status', ['upcoming', 'ongoing', 'completed', 'postponed', 'cancelled'].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) })))}
          <label className="grid gap-1 text-sm font-semibold">
            Date
            <input type="date" name="date" min={ev.startDate} max={ev.endDate} defaultValue={raw.date ?? ''} className={selectClass} />
          </label>
          <div className="col-span-2 flex gap-2 sm:col-span-3 lg:col-span-6">
            <button type="submit" className={buttonVariants({ size: 'sm' })}>Apply filters</button>
            {filtered && <Link href={`${path}/matches`} className={buttonVariants({ variant: 'ghost', size: 'sm' })}>Clear all</Link>}
          </div>
        </form>
      </details>

      {matches.length === 0 ? (
        <p className="rounded-lg border border-dashed border-white/15 bg-surface p-8 text-center text-muted">
          {filtered ? 'No matches fit these filters.' : 'No matches scheduled yet.'}
        </p>
      ) : (
        <>
          {/* Phones: one stacked item per match, Edit always in view. */}
          <ul className="rounded-lg bg-surface ring-1 ring-white/8 divide-y divide-white/8 overflow-hidden sm:hidden">
            {views.map((v) => (
              <li key={v.key} data-testid="match-item" className={cn('grid gap-2 border-l-4 p-4', v.status === 'ongoing' ? 'border-gold bg-gold/5' : 'border-transparent')}>
                <div className="flex items-start justify-between gap-3">
                  <div className="text-sm"><p className="font-semibold">{v.when}</p><p className="flex items-center gap-1.5 text-muted"><SportIcon name={v.sport ?? ''} className="size-4 shrink-0 text-gold" />{[v.sport, v.sub].filter(Boolean).join(' · ')}</p></div>
                  <StatusBadge status={v.status} />
                </div>
                {v.sides}
                <div className="flex gap-2">{v.actions}</div>
              </li>
            ))}
          </ul>
          <div className="rounded-lg bg-surface ring-1 ring-white/8 hidden min-w-0 overflow-x-auto sm:block">
            <Table>
              <TableHeader className="bg-raised">
                <TableRow><TableHead>Date</TableHead><TableHead>Match</TableHead><TableHead>Sport</TableHead><TableHead>Status</TableHead><TableHead><span className="sr-only">Actions</span></TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {views.map((v) => (
                  <TableRow key={v.key} data-testid="match-row" className={v.status === 'ongoing' ? 'bg-gold/5 hover:bg-gold/10' : undefined}>
                    <TableCell className="whitespace-nowrap">{v.when}</TableCell>
                    <TableCell className="min-w-48 whitespace-normal">{v.sides}</TableCell>
                    <TableCell className="whitespace-normal"><p className="flex items-center gap-2 font-semibold"><SportIcon name={v.sport ?? ''} className="size-4 shrink-0 text-gold" />{v.sport}</p><p className="text-muted">{v.sub}</p></TableCell>
                    <TableCell><StatusBadge status={v.status} /></TableCell>
                    <TableCell><div className="flex justify-end gap-2">{v.actions}</div></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}

export async function LeaderboardSection({ actor, branchId, eventId, api, search, path }: SectionProps & { search: Search; path: string }) {
  const page = Number(search.page) || 1;
  const [, board, ledger, houses] = await Promise.all([getEventForAdmin(actor, branchId, eventId), getLeaderboard(eventId), listPoints(actor, branchId, eventId, { page }), listHouses(actor, branchId, eventId)]);
  const house = new Map(houses.map((h) => [id(h), h]));
  const pages = Math.max(1, Math.ceil(ledger.total / ledger.pageSize));

  return (
    <div className="grid gap-10">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <section aria-labelledby="standings" className="min-w-0">
          <h2 id="standings" className="display mb-1 text-2xl">Standings</h2>
          <p className="mb-3 text-sm text-muted">Most points first. On a tie, the house that reached that total first ranks higher.</p>
          {board.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/15 bg-surface p-8 text-center text-muted">No houses yet.</p>
          ) : (
            <ol className="rounded-lg bg-surface ring-1 ring-white/8 divide-y divide-white/8 overflow-hidden" data-testid="leaderboard">
              {board.map(({ rank, house: h }) => (
                <li key={String(h._id)} className={cn('grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 px-3 md:px-5 py-4', rank === 1 && 'border-l-4 border-gold bg-gold/5')}>
                  <span className={cn('font-display text-3xl', rank === 1 ? 'text-gold' : 'text-muted')}>{rank}</span>
                  <span className="min-w-0 font-semibold">
                    <HouseName name={h.name} colour={h.colour} />
                  </span>
                  <span className="text-right"><strong className="display block text-3xl tabular-nums">{h.totalPoints.toLocaleString('en-IN')}</strong><span className="text-xs">points</span></span>
                </li>
              ))}
            </ol>
          )}
        </section>
        <div className="lg:sticky lg:top-20"><PointsForm endpoint={`${api}/points`} houses={houses.map((h) => ({ id: id(h), name: h.name, totalPoints: h.totalPoints }))} /></div>
      </div>

      <section aria-labelledby="history" className="min-w-0">
        <h2 id="history" className="display mb-1 text-2xl">Points history <span className="font-normal text-muted">({ledger.total})</span></h2>
        <p className="mb-3 text-sm text-muted">Entries can’t be edited or removed. To correct one, post a new entry the other way.</p>
        {ledger.items.length === 0 ? (
          <p className="rounded-lg border border-dashed border-white/15 bg-surface p-8 text-center text-muted">No points posted yet.</p>
        ) : (
          <>
          <ul className="rounded-lg bg-surface ring-1 ring-white/8 divide-y divide-white/8 overflow-hidden sm:hidden">
            {ledger.items.map((t) => {
              const h = house.get(String(t.houseId));
              return (
                <li key={String(t._id)} className="grid gap-1 p-4 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-semibold">{h ? <HouseName name={h.name} colour={h.colour} /> : 'Deleted house'}</span>
                    <span className="font-semibold tabular-nums">{t.amount > 0 ? `+${t.amount}` : `−${-t.amount}`} <span className="font-normal text-muted">→ {t.balanceAfter}</span></span>
                  </div>
                  <p>{t.reason}</p>
                  <p className="text-muted">{formatKolkata(t.createdAt as Date)} · {t.adminName}</p>
                </li>
              );
            })}
          </ul>
          <div className="rounded-lg bg-surface ring-1 ring-white/8 hidden min-w-0 overflow-x-auto sm:block">
            <Table>
              <TableHeader className="bg-raised">
                <TableRow><TableHead>When (IST)</TableHead><TableHead>House</TableHead><TableHead className="text-right">Change</TableHead><TableHead className="text-right">Total after</TableHead><TableHead>Reason</TableHead><TableHead>By</TableHead></TableRow>
              </TableHeader>
              <TableBody>
                {ledger.items.map((t) => {
                  const h = house.get(String(t.houseId));
                  return (
                    <TableRow key={String(t._id)}>
                      <TableCell>{formatKolkata(t.createdAt as Date)}</TableCell>
                      <TableCell>{h ? <HouseName name={h.name} colour={h.colour} /> : 'Deleted house'}</TableCell>
                      <TableCell className={cn('text-right font-bold tabular-nums', t.amount > 0 ? 'text-white' : 'text-danger')}>{t.amount > 0 ? `+${t.amount}` : `−${-t.amount}`}<span className="sr-only">{t.amount > 0 ? 'added' : 'deducted'}</span></TableCell>
                      <TableCell className="text-right tabular-nums">{t.balanceAfter}</TableCell>
                      <TableCell className="max-w-md whitespace-normal">{t.reason}</TableCell>
                      <TableCell>{t.adminName}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          </>
        )}
        {pages > 1 && (
          <nav aria-label="Points history pages" className="mt-3 flex items-center gap-3 text-sm">
            {page > 1 && <Link href={`${path}/leaderboard?page=${page - 1}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>Newer</Link>}
            <span>Page {page} of {pages}</span>
            {page < pages && <Link href={`${path}/leaderboard?page=${page + 1}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>Older</Link>}
          </nav>
        )}
      </section>
    </div>
  );
}
