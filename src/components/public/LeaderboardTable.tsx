import Link from 'next/link';
import { cn } from 'cn';
import type { getLeaderboard } from '@/services/points';
import { MediaImg, Swatch } from './bits';

type Rows = Awaited<ReturnType<typeof getLeaderboard>>;

export function LeaderboardTable({ rows, base, limit }: { rows: Rows; base: string; limit?: number }) {
  const shown = limit ? rows.slice(0, limit) : rows;
  return (
    <div className="overflow-x-auto rounded-lg border border-hairline bg-card">
      <table className="w-full text-left">
      <caption className="sr-only">House standings by points</caption>
      <thead className="border-b border-hairline bg-paper-deep text-sm text-ink-soft">
        <tr>
          <th scope="col" className="w-12 px-2 py-3 text-center md:w-20">Rank</th>
          <th scope="col" className="px-2">House</th>
          <th scope="col" className="px-3 text-right md:px-6">Points</th>
        </tr>
      </thead>
      <tbody>
        {shown.map(({ rank, house }) => {
          const identity = (
            <>
              {house.logoMediaId ? (
                <MediaImg fallback={house.name.charAt(0).toUpperCase()} id={house.logoMediaId} alt="" width={40} height={40} sizes="40px" className="team-logo size-9 md:size-10" />
              ) : <Swatch colour={house.colour} />}
              <span className="min-w-0 break-words">{house.name}</span>
            </>
          );
          return (
            <tr key={String(house._id)} className={cn('border-b border-hairline last:border-0', rank === 1 && 'bg-ink text-paper')}>
              <td className="text-center">
                <span className={cn('inline-grid size-8 place-items-center rounded-full font-bold tabular-nums', rank === 1 ? 'bg-accent text-ink' : 'text-ink-soft')}>{rank}</span>
              </td>
              <th scope="row" className="px-2 py-2 text-base md:text-lg">
                {house.slug ? (
                  <Link href={`${base}/houses/${house.slug}`} className="flex min-h-11 items-center gap-2 underline-offset-4 hover:underline md:gap-3">{identity}</Link>
                ) : <span className="flex min-h-11 items-center gap-2">{identity}</span>}
              </th>
              <td className="px-3 text-right font-heading text-3xl font-extrabold tabular-nums md:px-6 md:text-4xl">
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
