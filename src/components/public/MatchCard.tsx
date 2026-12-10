import Link from 'next/link';
import { ArrowUpRight, CalendarDays, Trophy } from 'lucide-react';
import { cn } from 'cn';
import { formatDay, toKolkataDate } from '@/lib/time';
import { CATEGORIES, ROUNDS, slotName } from '@/lib/utils';
import { MatchStatus, MediaImg, Swatch, type Index } from './bits';
import { LinkPending } from './LinkPending';
import { SportIcon } from '@/components/fest/SportIcon';
import { Rise } from '@/components/fest/motion';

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
    <div className={cn('flex min-h-12 items-center gap-3', decided && !won && 'text-muted')}>
      {house?.logoMediaId ? (
        <MediaImg fallback={house.name.charAt(0).toUpperCase()} id={house.logoMediaId} alt="" width={40} height={40} sizes="40px" className="team-logo size-10" />
      ) : (
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-raised"><Swatch colour={house?.colour} className="size-4" /></span>
      )}
      <span className={cn('min-w-0 flex-1 text-lg leading-tight break-words', won ? 'font-black' : 'font-bold')}>{house?.name ?? 'TBD'}</span>
      {won && (
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gold px-2.5 py-1 text-[0.7rem] font-extrabold tracking-[0.12em] text-on-gold uppercase">
          <Trophy aria-hidden className="size-3.5" />
          Won
        </span>
      )}
    </div>
  );
}

/** One match: sport and status, house vs house, which day. The whole card opens the match page. */
export function MatchCard({ m, ix, base }: { m: PublicMatch; ix: Index; base: string }) {
  const sport = ix.sport.get(String(m.sportId));
  const round = m.slot ? slotName(m.slot) : ROUNDS[m.round as keyof typeof ROUNDS];
  const details = [sport?.participation === 'solo' ? 'Individual' : sport?.participation === 'team' ? 'Team event' : null, CATEGORIES[m.category as keyof typeof CATEGORIES], round].filter(Boolean);
  const date = toKolkataDate(new Date(m.scheduledAt));
  const live = m.status === 'ongoing';
  return (
    <Link
      href={`${base}/matches/${String(m._id)}`}
      className={cn(
        'tap group relative flex h-full flex-col overflow-hidden rounded-lg bg-surface ring-1 hover:ring-gold/50',
        live ? 'ring-gold/60' : 'ring-white/8',
        m.status === 'cancelled' && 'opacity-75',
      )}
    >
      <div className="flex items-start justify-between gap-3 px-4 pt-4 md:px-5">
        <div className="min-w-0">
          <p className={cn('flex items-center gap-2 text-sm font-extrabold tracking-[0.12em] uppercase', live ? 'text-gold' : 'text-muted')}>
            <SportIcon name={sport?.name ?? ''} className="size-4 shrink-0" />
            <span className="min-w-0 break-words">{sport?.name ?? 'Match'}</span>
          </p>
          {details.length > 0 && <p className="mt-1 text-sm text-muted">{details.join(' · ')}</p>}
        </div>
        <MatchStatus status={m.status} />
      </div>
      <div className="flex-1 px-4 py-3 md:px-5">
        <Side id={m.house1Id} m={m} ix={ix} />
        <p aria-hidden className="my-1 ml-[3.25rem] font-display text-sm tracking-[0.2em] text-gold/80 uppercase">vs</p>
        <Side id={m.house2Id} m={m} ix={ix} />
      </div>
      <p className="flex items-center gap-2 border-t border-white/8 px-4 py-3 text-sm text-muted md:px-5">
        <CalendarDays aria-hidden className="size-4" /><time dateTime={date}>{formatDay(date)}</time>
        <span className="ml-auto inline-flex items-center gap-1 font-bold text-white group-hover:text-gold">Match details <ArrowUpRight aria-hidden className="size-4" /></span>
      </p>
      <LinkPending edge="top" />
    </Link>
  );
}

export function MatchList({ matches, ix, base, cols = 'md:grid-cols-2' }: { matches: PublicMatch[]; ix: Index; base: string; cols?: string }) {
  return (
    <ul className={cn('grid gap-4 md:gap-5', cols)}>
      {matches.map((m, i) => (
        <Rise as="li" key={String(m._id)} delay={Math.min(i, 6) * 0.06}>
          <MatchCard m={m} ix={ix} base={base} />
        </Rise>
      ))}
    </ul>
  );
}
