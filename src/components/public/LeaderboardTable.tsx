import Link from 'next/link';
import { cn } from 'cn';
import type { getLeaderboard } from '@/services/points';
import { clampPct } from '@/lib/clamp-pct';
import { CountUp, FillBar } from '@/components/fest/motion';
import { MediaImg, Swatch } from './bits';

type Rows = Awaited<ReturnType<typeof getLeaderboard>>;

/** Standings: rank, house (colour beside the name), a bar in the house colour against the leader, and points. */
/** `compact`: for a narrow side panel — no logo tile, no box of its own. */
export function LeaderboardTable({ rows, base, limit, compact }: { rows: Rows; base: string; limit?: number; compact?: boolean }) {
  const shown = limit ? rows.slice(0, limit) : rows;
  const max = Math.max(0, ...rows.map(({ house }) => house.totalPoints));
  return (
    <div className={cn('overflow-hidden', compact ? '-mx-2' : 'rounded-lg bg-surface ring-1 ring-white/6')}>
      <table className="w-full text-left">
        <caption className="sr-only">House standings by points</caption>
        <thead className="border-b border-white/8 text-xs font-bold tracking-[0.14em] text-muted uppercase">
          <tr>
            <th scope="col" className={cn('w-14 py-3 pl-4', !compact && 'md:w-24 md:pl-6')}>Rank</th>
            <th scope="col" className="px-3 py-3">House</th>
            <th scope="col" className="py-3 pr-4 pl-3 text-right md:pr-6">Points</th>
          </tr>
        </thead>
        <tbody>
          {shown.map(({ rank, house }) => {
            const pct = max > 0 ? clampPct((house.totalPoints / max) * 100) : 0;
            const behind = max - house.totalPoints;
            const lead = rank === 1;
            return (
              <tr key={String(house._id)} className={cn('border-b border-white/6 last:border-0', lead && 'shadow-[inset_3px_0_0_var(--gold)]')}>
                <td className="py-4 pl-4 align-middle md:pl-6">
                  <span className={cn('font-display text-4xl leading-none tabular-nums md:text-5xl', lead ? 'text-gold' : 'text-white/80')}>{rank}</span>
                </td>
                <th scope="row" className="min-w-0 px-3 py-4 text-left font-normal">
                  <span className="sr-only">Rank {rank} of {rows.length}: </span>
                  <span className="flex items-center gap-3">
                    {compact ? null : house.logoMediaId ? (
                      <MediaImg fallback={house.name.charAt(0).toUpperCase()} id={house.logoMediaId} alt="" width={48} height={48} sizes="48px" className="team-logo size-11 md:size-12" />
                    ) : (
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-raised md:size-12"><Swatch colour={house.colour} className="size-5" /></span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2 text-base font-extrabold md:text-lg">
                        <Swatch colour={house.colour} className="size-3" />
                        {house.slug ? (
                          <Link href={`${base}/houses/${house.slug}`} className="min-w-0 break-words underline-offset-4 hover:text-gold hover:underline">{house.name}</Link>
                        ) : <span className="min-w-0 break-words">{house.name}</span>}
                      </span>
                      <span role="img" aria-label={`${house.name} has ${Math.round(pct)} percent of the leader's points`} className="mt-2 block max-w-72">
                        <FillBar pct={pct} colour={house.colour} />
                      </span>
                      <span className="mt-1.5 block text-xs text-muted md:text-sm">
                        {lead ? `Leading the board · top of ${rows.length}` : `${behind.toLocaleString('en-IN')} pts behind leader`}
                      </span>
                    </span>
                  </span>
                </th>
                <td className="py-4 pr-4 pl-3 text-right align-middle md:pr-6">
                  <CountUp value={house.totalPoints} className={cn('font-display text-3xl md:text-4xl', lead && 'text-gold')} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
