import Link from 'next/link';
import { cn } from 'cn';
import type { getLeaderboard } from '@/services/points';
import { MediaImg, Swatch } from './bits';

type Rows = Awaited<ReturnType<typeof getLeaderboard>>;

export function LeaderboardTable({ rows, base, limit }: { rows: Rows; base: string; limit?: number }) {
  const shown = limit ? rows.slice(0, limit) : rows;
  const max = Math.max(0, ...rows.map(({ house }) => house.totalPoints));
  return (
    <div className="overflow-hidden rounded-lg border border-hairline bg-card">
      <table className="w-full text-left">
      <caption className="sr-only">House standings by points</caption>
      <thead className="border-b border-hairline bg-paper-deep text-sm text-ink-soft">
        <tr>
          <th scope="col" className="w-24 md:w-28"><span className="sr-only">Logo</span></th>
          <th scope="col" className="px-3">House</th>
          <th scope="col" className="px-3 text-right md:px-6">Points</th>
        </tr>
      </thead>
      <tbody>
        {shown.map(({ rank, house }) => {
          const pct = max > 0 ? Math.max(0, Math.min(100, (house.totalPoints / max) * 100)) : 0;
          const behind = max - house.totalPoints;
          return (
            <tr key={String(house._id)} className={cn('h-24 border-b border-hairline last:border-0 md:h-28', rank === 1 && 'bg-ink text-paper')}>
              <td className="border-r border-hairline bg-white p-0">
                <span className="relative block h-24 w-full p-1.5 md:h-28">
                  {house.logoMediaId ? (
                    <MediaImg fallback={house.name.charAt(0).toUpperCase()} id={house.logoMediaId} alt="" width={112} height={112} sizes="112px" className="h-full w-full rounded-xl border border-hairline bg-white object-contain p-2" />
                  ) : (
                    <span className="grid h-full w-full place-items-center rounded-xl border border-hairline bg-white">
                      <Swatch colour={house.colour} className="size-8" />
                    </span>
                  )}
                  <span className={cn('absolute right-1 bottom-1 grid size-6 place-items-center rounded-full border border-ink text-xs font-bold tabular-nums', rank === 1 ? 'bg-accent text-ink' : 'bg-ink text-paper')}>{rank}</span>
                </span>
              </td>
              <th scope="row" className="min-w-0 px-3 py-3 text-left text-base md:text-lg">
                <span className="sr-only">Rank {rank} of {rows.length}: </span>
                <span className="flex items-center gap-2">
                  <Swatch colour={house.colour} className="size-4 shrink-0" />
                  {house.slug ? (
                    <Link href={`${base}/houses/${house.slug}`} className="min-w-0 break-words underline-offset-4 hover:underline">{house.name}</Link>
                  ) : <span className="min-w-0 break-words">{house.name}</span>}
                </span>
                <span
                  role="img"
                  aria-label={`${house.name} has ${Math.round(pct)} percent of the leader's points`}
                  className={cn('mt-2 ml-6 block h-2 w-full max-w-56 overflow-hidden rounded-full', rank === 1 ? 'bg-paper/20' : 'bg-ink/10')}
                >
                  <span className={cn('bar-fill block h-full rounded-full', rank === 1 ? 'bg-accent' : 'bg-ink')} style={{ width: `${pct}%` }} />
                </span>
                <span className={cn('mt-1.5 ml-6 block text-xs md:text-sm', rank === 1 ? 'text-paper/70' : 'text-ink-soft')}>
                  {rank === 1
                    ? `Leading the board · top of ${rows.length}`
                    : `${behind.toLocaleString('en-IN')} pts behind leader`}
                </span>
              </th>
              <td className="px-3 py-3 md:px-6">
                <span className="block text-right font-heading text-3xl font-extrabold tabular-nums md:text-4xl">
                  {house.totalPoints.toLocaleString('en-IN')}
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
      </table>
    </div>
  );
}
