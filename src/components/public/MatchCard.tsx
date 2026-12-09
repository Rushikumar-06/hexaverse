import Link from 'next/link';
import { ArrowUpRight, CalendarDays, Trophy } from 'lucide-react';
import { cn } from 'cn';
import { formatDay, toKolkataDate } from '@/lib/time';
import { CATEGORIES, ROUNDS, slotName } from '@/lib/utils';
import { MatchStatus, MediaImg, Swatch, type Index } from './bits';
import { LinkPending } from './LinkPending';

type Ref = { toString(): string } | null | undefined;
export type PublicMatch = {
  _id: Ref; sportId: Ref; category?: string | null; round?: string | null; slot?: string | null; house1Id?: Ref; house2Id?: Ref;
  scheduledAt: Date; winnerHouseId?: Ref; status: string;
};

/** "Football · Men's · Final" */
export function matchTitle(m: PublicMatch, ix: Index) {
  return [ix.sport.get(String(m.sportId))?.name, CATEGORIES[m.category as keyof typeof CATEGORIES], m.slot ? slotName(m.slot) : ROUNDS[m.round as keyof typeof ROUNDS]].filter(Boolean).join(' · ');
}

function Side({ id, m, ix }: { id: Ref; m: PublicMatch; ix: Index }) {
  const house = ix.house.get(String(id));
  const decided = m.status === 'completed' && m.winnerHouseId != null;
  const won = decided && String(m.winnerHouseId) === String(id);
  return (
    <div className={cn('flex min-h-12 items-center gap-3', decided && !won && 'text-ink-faint')}>
      {house?.logoMediaId ? (
        <MediaImg fallback={house.name.charAt(0).toUpperCase()} id={house.logoMediaId} alt="" width={40} height={40} sizes="40px" className="team-logo size-10" />
      ) : (
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-paper-deep"><Swatch colour={house?.colour} /></span>
      )}
      <span className={cn('min-w-0 flex-1 break-words text-lg', won ? 'font-extrabold' : 'font-semibold')}>{house?.name ?? 'TBD'}</span>
      {won && (
        <span className="inline-flex items-center gap-1 border-2 border-ink bg-accent px-2 py-0.5 font-mono text-[0.6875rem] font-bold tracking-[0.14em] text-ink uppercase">
          <Trophy aria-hidden className="size-3.5" />
          Won
        </span>
      )}
    </div>
  );
}

/** One match: what, who, which day. The whole card opens the match page. */
export function MatchCard({ m, ix, base }: { m: PublicMatch; ix: Index; base: string }) {
  const sport = ix.sport.get(String(m.sportId));
  const round = m.slot ? slotName(m.slot) : ROUNDS[m.round as keyof typeof ROUNDS];
  const details = [sport?.participation === 'solo' ? 'Individual' : sport?.participation === 'team' ? 'Team event' : null, CATEGORIES[m.category as keyof typeof CATEGORIES], round].filter(Boolean);
  const date = toKolkataDate(new Date(m.scheduledAt));
  return (
    <Link
      href={`${base}/matches/${String(m._id)}`}
      className={cn('surface lift group relative flex h-full flex-col overflow-hidden', m.status === 'ongoing' && 'live-ring', m.status === 'cancelled' && 'shadow-none')}
    >
      <div className="flex items-start justify-between gap-3 border-b border-hairline px-4 py-3 md:px-5">
        <div className="min-w-0">
          <p className="font-heading text-2xl leading-tight font-extrabold break-words">{sport?.name ?? 'Match'}</p>
          <p className="mt-1 text-sm text-ink-soft">{details.join(' · ')}</p>
        </div>
        <MatchStatus status={m.status} />
      </div>
      <div className="flex-1 divide-y divide-hairline px-4 py-2 md:px-5">
        <Side id={m.house1Id} m={m} ix={ix} />
        <Side id={m.house2Id} m={m} ix={ix} />
      </div>
      <p className="flex items-center gap-2 border-t border-hairline bg-paper px-4 py-3 text-sm text-ink-soft md:px-5">
        <CalendarDays aria-hidden className="size-4" /><time dateTime={date}>{formatDay(date)}</time>
        <span className="ml-auto inline-flex items-center gap-1 font-semibold text-ink">Match details <ArrowUpRight aria-hidden className="size-4" /></span>
      </p>
      <LinkPending edge="top" />
    </Link>
  );
}

export function MatchList({ matches, ix, base, cols = 'md:grid-cols-2' }: { matches: PublicMatch[]; ix: Index; base: string; cols?: string }) {
  return (
    <ul className={cn('deal grid gap-5', cols)}>
      {matches.map((m) => (
        <li key={String(m._id)}>
          <MatchCard m={m} ix={ix} base={base} />
        </li>
      ))}
    </ul>
  );
}
