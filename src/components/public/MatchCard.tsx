import Link from 'next/link';
import { MapPin, Trophy } from 'lucide-react';
import { cn } from 'cn';
import { formatKolkata } from '@/lib/time';
import { MatchStatus, type Index } from './bits';
import { LinkPending } from './LinkPending';

type Ref = { toString(): string } | null | undefined;
export type PublicMatch = {
  _id: Ref; sportId: Ref; categoryId?: Ref; roundId?: Ref; house1Id: Ref; house2Id: Ref;
  scheduledAt: Date; playingArea?: string | null; house1Score?: number | null; house2Score?: number | null;
  winnerHouseId?: Ref; status: string;
};

/** "Football · Men · Final" */
export function matchTitle(m: PublicMatch, ix: Index) {
  return [ix.sport.get(String(m.sportId))?.name, ix.category.get(String(m.categoryId))?.name, ix.round.get(String(m.roundId))?.name].filter(Boolean).join(' · ');
}

function Side({ id, score, m, ix }: { id: Ref; score?: number | null; m: PublicMatch; ix: Index }) {
  const house = ix.house.get(String(id));
  const decided = m.status === 'completed' && m.winnerHouseId != null;
  const won = decided && String(m.winnerHouseId) === String(id);
  return (
    <div className={cn('flex min-h-12 items-center gap-3', decided && !won && 'text-muted-foreground')}>
      <span aria-hidden className="h-8 w-1 shrink-0 rounded-full" style={{ background: house?.colour ?? 'var(--navy-200)' }} />
      <span className={cn('min-w-0 flex-1 truncate text-lg', won ? 'font-extrabold' : 'font-semibold')}>{house?.name ?? 'House'}</span>
      {won && (
        <span className="inline-flex items-center gap-1 rounded-full bg-navy-950 px-2.5 py-1 text-[0.6875rem] font-bold tracking-[0.12em] text-white uppercase">
          <Trophy aria-hidden className="size-3.5" />
          Won
        </span>
      )}
      <span className={cn('display w-14 text-right text-[2.5rem]', score == null && 'text-navy-200')}>
        {score ?? '–'}
        {score == null && <span className="sr-only">no score yet</span>}
      </span>
    </div>
  );
}

/** One match: what, who with scores, when and where. The whole card opens the match page. */
export function MatchCard({ m, ix, base }: { m: PublicMatch; ix: Index; base: string }) {
  const title = matchTitle(m, ix) || 'Match';
  return (
    <Link
      href={`${base}/matches/${String(m._id)}`}
      className={cn('surface lift group relative block h-full overflow-hidden p-5', m.status === 'ongoing' && 'live-ring', m.status === 'cancelled' && 'bg-navy-50 shadow-none')}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="kicker pt-1.5 text-[0.6875rem] text-muted-foreground">{title}</p>
        <MatchStatus status={m.status} />
      </div>
      <div className="mt-3 divide-y divide-navy-100">
        <Side id={m.house1Id} score={m.house1Score} m={m} ix={ix} />
        <Side id={m.house2Id} score={m.house2Score} m={m} ix={ix} />
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-navy-100 pt-3 text-sm text-muted-foreground">
        <time dateTime={new Date(m.scheduledAt).toISOString()}>{formatKolkata(m.scheduledAt)}</time>
        {m.playingArea && (
          <span className="inline-flex items-center gap-1">
            <MapPin aria-hidden className="size-3.5" />
            {m.playingArea}
          </span>
        )}
      </p>
      <LinkPending edge="top" />
    </Link>
  );
}

export function MatchList({ matches, ix, base, cols = 'md:grid-cols-2' }: { matches: PublicMatch[]; ix: Index; base: string; cols?: string }) {
  return (
    <ul className={cn('deal grid gap-4', cols)}>
      {matches.map((m) => (
        <li key={String(m._id)}>
          <MatchCard m={m} ix={ix} base={base} />
        </li>
      ))}
    </ul>
  );
}
