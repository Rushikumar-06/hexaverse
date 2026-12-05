import Link from 'next/link';
import { cn } from 'cn';
import type { getLeaderboard } from '@/services/points';
import { MediaImg, Swatch } from './bits';

type Rows = Awaited<ReturnType<typeof getLeaderboard>>;

/** House standings. Rank 1 sits on the navy field; equal points keep the first-to-reach order. */
export function LeaderboardTable({ rows, base, limit }: { rows: Rows; base: string; limit?: number }) {
  const shown = limit ? rows.slice(0, limit) : rows;
  return (
    <table className="w-full border-separate border-spacing-y-2 text-left">
      <caption className="sr-only">House standings by points</caption>
      <thead className="text-sm text-muted-foreground">
        <tr>
          <th scope="col" className="w-14 px-4 font-semibold">Rank</th>
          <th scope="col" className="font-semibold">House</th>
          <th scope="col" className="px-4 text-right font-semibold">Points</th>
        </tr>
      </thead>
      <tbody>
        {shown.map(({ rank, house }) => {
          const top = rank === 1;
          return (
            <tr key={String(house._id)} className={cn(top ? 'bg-navy-950 text-white' : 'bg-white')}>
              <td className={cn('rounded-l-xl px-4 py-3 text-2xl font-extrabold', !top && 'border-y border-l border-border')}>{rank}</td>
              <th scope="row" className={cn('py-3 font-bold', !top && 'border-y border-border')}>
                <Link href={`${base}/houses/${house.slug}`} className="flex min-h-11 items-center gap-3 text-lg hover:underline underline-offset-4">
                  {house.logoMediaId ? (
                    <MediaImg id={house.logoMediaId} alt="" width={40} height={40} sizes="40px" className="size-10 rounded-lg" />
                  ) : (
                    <Swatch colour={house.colour} className="size-5" />
                  )}
                  <span className="flex items-center gap-2">
                    {house.logoMediaId && <Swatch colour={house.colour} />}
                    {house.name}
                  </span>
                </Link>
              </th>
              <td className={cn('rounded-r-xl px-4 py-3 text-right text-2xl font-extrabold', !top && 'border-y border-r border-border')}>
                {house.totalPoints.toLocaleString('en-IN')}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
