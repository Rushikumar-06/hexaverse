import Link from 'next/link';
import { cn } from 'cn';
import type { getLeaderboard } from '@/services/points';
import { MediaImg, Swatch } from './bits';

type Rows = Awaited<ReturnType<typeof getLeaderboard>>;

/** House standings as a zine table: giant mono ranks, leader on an ink block with an accent rail. */
export function LeaderboardTable({ rows, base, limit }: { rows: Rows; base: string; limit?: number }) {
  const shown = limit ? rows.slice(0, limit) : rows;
  const max = Math.max(1, ...rows.map((r) => r.house.totalPoints));
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-[3px] border-ink bg-paper text-left">
      <caption className="sr-only">House standings by points</caption>
      <thead className="mono border-b-[3px] border-ink text-[0.6875rem] font-bold tracking-[0.2em] text-ink-soft uppercase">
        <tr>
          <th scope="col" className="w-20 px-4 py-3 font-bold">Rank</th>
          <th scope="col" className="font-bold">House</th>
          <th scope="col" className="px-4 py-3 text-right font-bold">Points</th>
        </tr>
      </thead>
      <tbody className="deal">
        {shown.map(({ rank, house }) => {
          const top = rank === 1;
          return (
            <tr key={String(house._id)} className={cn('group border-b-2 border-ink/15 last:border-b-0', top && 'border-ink bg-ink text-paper')}>
              <td className="mono relative px-4 py-3 text-2xl font-extrabold">
                {top && <span aria-hidden className="absolute top-0 left-0 h-full w-1.5 bg-accent" />}
                <span className={cn('pl-2', top ? 'text-accent' : 'text-ink-soft')}>{rank}</span>
              </td>
              <th scope="row" className="py-4 font-bold">
                {house.slug ? (
                <Link href={`${base}/houses/${house.slug}`} className="flex min-h-11 items-center gap-3 text-lg">
                  {house.logoMediaId ? (
                    <MediaImg id={house.logoMediaId} alt="" width={40} height={40} sizes="40px" className="size-10 border-2 border-current" />
                  ) : (
                    <Swatch colour={house.colour} className="size-5" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 underline-offset-4 group-hover:underline">
                      {house.name}
                    </span>
                    <span aria-hidden className={cn('mt-2 block h-1.5 max-w-60 overflow-hidden rounded-full', top ? 'bg-paper/15' : 'bg-ink/10')}>
                      <span className="bar-fill block h-full rounded-full" style={{ width: `${(house.totalPoints / max) * 100}%`, background: top ? 'var(--accent)' : (house.colour ?? 'var(--ink)') }} />
                    </span>
                  </span>
                </Link>
                ) : (
                <span className="flex min-h-11 items-center gap-3 text-lg">
                  <Swatch colour={house.colour} className="size-5" />
                  <span className="min-w-0 flex-1">{house.name}</span>
                </span>
                )}
              </th>
              <td className="mono px-4 py-4 text-right text-xl font-extrabold tabular-nums md:text-2xl">
                {house.totalPoints.toLocaleString('en-IN')}
              </td>
            </tr>
          );
        })}
      </tbody>
      </table>
    </div>
  );
}
