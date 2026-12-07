import Link from 'next/link';
import { Trophy } from 'lucide-react';
import { cn } from 'cn';
import { formatDay, toKolkataDate } from '@/lib/time';
import { CATEGORIES, ROUNDS } from '@/lib/utils';
import { MatchStatus, type Index } from './bits';
import { LinkPending } from './LinkPending';

type Ref = { toString(): string } | null | undefined;
export type PublicMatch = {
  _id: Ref; sportId: Ref; category?: string | null; round?: string | null; house1Id?: Ref; house2Id?: Ref;
  scheduledAt: Date; winnerHouseId?: Ref; status: string;
};

/** "Football · Men's · Final" */
export function matchTitle(m: PublicMatch, ix: Index) {
  return [ix.sport.get(String(m.sportId))?.name, CATEGORIES[m.category as keyof typeof CATEGORIES], ROUNDS[m.round as keyof typeof ROUNDS]].filter(Boolean).join(' · ');
}

function Side({ id, m, ix }: { id: Ref; m: PublicMatch; ix: Index }) {
  const house = ix.house.get(String(id));
  const decided = m.status === 'completed' && m.winnerHouseId != null;
  const won = decided && String(m.winnerHouseId) === String(id);
  return (
    <div className={cn('flex min-h-12 items-center gap-3', decided && !won && 'text-ink-faint')}>
      <span aria-hidden className="h-9 w-2 shrink-0" style={{ background: house?.colour ?? 'var(--hairline)' }} />
      <span className={cn('min-w-0 flex-1 truncate text-lg', won ? 'font-extrabold' : 'font-semibold')}>{house?.name ?? 'TBD'}</span>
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
  const title = matchTitle(m, ix) || 'Match';
  return (
    <Link
      href={`${base}/matches/${String(m._id)}`}
      className={cn('surface lift group relative block h-full overflow-hidden bg-paper p-5', m.status === 'ongoing' && 'live-ring', m.status === 'cancelled' && 'shadow-none')}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="mono pt-1.5 text-[0.6875rem] font-bold tracking-[0.18em] text-ink-soft uppercase">{title}</p>
        <MatchStatus status={m.status} />
      </div>
      <div className="mt-3 divide-y-2 divide-ink/10">
        <Side id={m.house1Id} m={m} ix={ix} />
        <Side id={m.house2Id} m={m} ix={ix} />
      </div>
      <p className="mono mt-3 border-t-[3px] border-ink pt-3 text-[0.72rem] font-bold tracking-[0.18em] text-ink-soft uppercase">
        <time dateTime={toKolkataDate(new Date(m.scheduledAt))}>{formatDay(toKolkataDate(new Date(m.scheduledAt)))}</time>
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
