import Link from 'next/link';
import { cn } from 'cn';
import type { getLeaderboard } from '@/services/points';
import { MediaImg, Swatch } from './bits';

type Rows = Awaited<ReturnType<typeof getLeaderboard>>;

/** House standings. Rank 1 sits on the navy field; equal points keep the first-to-reach order. */
export function LeaderboardTable({ rows, base, limit }: { rows: Rows; base: string; limit?: number }) {
  const shown = limit ? rows.slice(0, limit) : rows;
  const max = Math.max(1, ...rows.map((r) => r.house.totalPoints));
  return (
    <table className="w-full border-separate border-spacing-y-2.5 text-left">
      <caption className="sr-only">House standings by points</caption>
      <thead className="kicker text-[0.6875rem] text-muted-foreground">
        <tr>
          <th scope="col" className="w-16 px-5 font-bold">Rank</th>
          <th scope="col" className="font-bold">House</th>
          <th scope="col" className="px-5 text-right font-bold">Points</th>
        </tr>
      </thead>
      <tbody className="deal">
        {shown.map(({ rank, house }) => {
          const top = rank === 1;
          const cell = top ? '' : 'border-y border-border bg-white';
          return (
            <tr key={String(house._id)} className={cn('group', top && 'text-white')}>
              <td className={cn('display rounded-l-2xl px-5 py-4 text-4xl', top ? 'bg-navy-950' : cn(cell, 'border-l text-navy-200'))}>
                {top ? <span className="text-azure-400">{rank}</span> : rank}
              </td>
              <th scope="row" className={cn('py-4 font-bold', top ? 'bg-navy-950' : cell)}>
                <Link href={`${base}/houses/${house.slug}`} className="flex min-h-11 items-center gap-3 text-lg">
                  {house.logoMediaId ? (
                    <MediaImg id={house.logoMediaId} alt="" width={40} height={40} sizes="40px" className="size-10 rounded-lg" />
                  ) : (
                    <Swatch colour={house.colour} className="size-5" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 underline-offset-4 group-hover:underline">
                      {house.logoMediaId && <Swatch colour={house.colour} />}
                      {house.name}
                    </span>
                    <span aria-hidden className={cn('mt-2 block h-1.5 max-w-60 overflow-hidden rounded-full', top ? 'bg-white/10' : 'bg-navy-100')}>
                      <span className="bar-fill block h-full rounded-full" style={{ width: `${(house.totalPoints / max) * 100}%`, background: house.colour ?? 'var(--azure-600)' }} />
                    </span>
                  </span>
                </Link>
              </th>
              <td className={cn('display rounded-r-2xl px-5 py-4 text-right text-4xl', top ? 'bg-navy-950' : cn(cell, 'border-r'))}>
                {house.totalPoints.toLocaleString('en-IN')}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
