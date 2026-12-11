import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LeaderboardTable } from '@/components/public/LeaderboardTable';
import { RefreshButton } from '@/components/public/RefreshButton';
import { Empty, HouseLogo, PageTitle } from '@/components/public/bits';
import { formatKolkata } from '@/lib/time';
import { getPublicEvent, getPublicLeaderboard } from '@/services/public';

export const metadata: Metadata = { title: 'Standings' };

type Rows = Awaited<ReturnType<typeof getPublicLeaderboard>>;
const chartNumber = new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 });

function PointsChart({ rows }: { rows: Rows }) {
  const max = rows[0].house.totalPoints || 1;
  return (
    <figure aria-labelledby="points-chart-title" className="mb-6 rounded-lg bg-surface p-4 ring-1 ring-white/6 md:p-6">
      <figcaption id="points-chart-title" className="display text-2xl">Points by house</figcaption>
      <div tabIndex={0} role="group" aria-label="House points columns" className="overflow-x-auto">
        <ul className="flex gap-2 pt-7 pb-1 md:gap-4">
          {rows.map(({ house }) => (
            <li key={String(house._id)} className="min-w-11 flex-1 text-center">
              <div aria-hidden className="flex h-36 items-end justify-center border-b border-white/20 md:h-44">
                <div className="relative w-full max-w-24 rounded-t"
                  style={{ height: `${(house.totalPoints / max) * 100}%`, backgroundColor: house.colour }}>
                  {house.totalPoints > 0 && <span className="absolute inset-0 rounded-t ring-1 ring-white/30 ring-inset" />}
                  <span className="absolute inset-x-0 bottom-full mb-1 text-xs font-bold whitespace-nowrap tabular-nums md:text-sm">{chartNumber.format(house.totalPoints)}</span>
                </div>
              </div>
              <div className="mt-2 flex min-w-0 flex-col items-center gap-1.5">
                <HouseLogo house={house} size={32} />
                <span className="w-full text-xs font-bold break-words md:text-sm">{house.name}</span>
                <span className="sr-only">{house.totalPoints.toLocaleString('en-IN')} points</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}

export default async function LeaderboardPage({ params }: PageProps<'/branches/[branchSlug]/[eventSlug]/leaderboard'>) {
  const { branchSlug, eventSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev) notFound();
  const rows = await getPublicLeaderboard(ev);
  return (
    <>
      <PageTitle>Standings</PageTitle>
      {rows.length ? (
        <>
          <PointsChart rows={rows} />
          <LeaderboardTable rows={rows} base={`/branches/${ev.branch.slug}/${ev.slug}`} />
          <div className="mt-3 flex max-w-[65ch] flex-wrap items-center gap-3">
            <p className="text-sm text-muted">
              Houses with equal points are ranked by who reached that total first. As of {formatKolkata(new Date())}.
            </p>
            <RefreshButton />
          </div>
        </>
      ) : (
        <Empty title="No houses yet">Standings appear once houses are added to this event.</Empty>
      )}
    </>
  );
}
