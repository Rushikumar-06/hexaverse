import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LeaderboardTable } from '@/components/public/LeaderboardTable';
import { Empty, PageTitle } from '@/components/public/bits';
import { formatKolkata } from '@/lib/time';
import { getPublicEvent, getPublicLeaderboard } from '@/services/public';

export const metadata: Metadata = { title: 'Standings' };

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
          <LeaderboardTable rows={rows} base={`/branches/${ev.branch.slug}/${ev.slug}`} />
          <p className="mt-3 max-w-[65ch] text-sm text-muted-foreground">
            Houses with equal points are ranked by who reached that total first. As of {formatKolkata(new Date())}; refresh for the latest.
          </p>
        </>
      ) : (
        <Empty title="No houses yet">Standings appear once houses are added to this event.</Empty>
      )}
    </>
  );
}
