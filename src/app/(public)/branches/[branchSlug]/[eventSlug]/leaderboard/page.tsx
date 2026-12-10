import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LeaderboardTable } from '@/components/public/LeaderboardTable';
import { RefreshButton } from '@/components/public/RefreshButton';
import { Empty, PageTitle, Swatch } from '@/components/public/bits';
import { LazyScene } from '@/components/three/LazyScene';
import { formatKolkata } from '@/lib/time';
import { podiumSlots, type PodiumSlot } from '@/lib/podium';
import { getPublicEvent, getPublicLeaderboard } from '@/services/public';

export const metadata: Metadata = { title: 'Standings' };

/** Flat podium: the still fallback for the 3D one, same steps and names. */
function FlatPodium({ slots }: { slots: PodiumSlot[] }) {
  return (
    <div aria-hidden className="flex h-full items-end justify-center gap-2 px-4 pb-4 md:gap-3">
      {slots.map((s) => (
        <div key={s.place} className="flex w-full max-w-40 flex-col items-center text-center">
          <span className="font-display text-3xl text-gold md:text-4xl">{s.place}</span>
          <span className="mt-1 flex max-w-full items-center gap-1.5 text-sm font-extrabold break-words md:text-base"><Swatch colour={s.colour} />{s.name}</span>
          <span className="mb-2 text-xs text-muted">{s.points.toLocaleString('en-IN')} pts</span>
          <span className="block w-full rounded-t-md border-t-2 border-gold ring-1 ring-white/15" style={{ height: `${s.height * 9}rem`, background: s.colour }} />
        </div>
      ))}
    </div>
  );
}

export default async function LeaderboardPage({ params }: PageProps<'/branches/[branchSlug]/[eventSlug]/leaderboard'>) {
  const { branchSlug, eventSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev) notFound();
  const rows = await getPublicLeaderboard(ev);
  const slots = podiumSlots(rows.map(({ rank, house }) => ({ rank, name: house.name, colour: house.colour, points: house.totalPoints })));
  return (
    <>
      <PageTitle>Standings</PageTitle>
      {rows.length ? (
        <>
          <LazyScene
            scene="podium"
            props={{ slots }}
            label={`Podium: ${slots.slice().sort((a, b) => a.place - b.place).map((s) => `${s.place}. ${s.name}`).join(', ')}`}
            className="mb-6 h-72 overflow-hidden rounded-lg bg-surface ring-1 ring-white/6 md:h-96"
            fallback={<FlatPodium slots={slots} />}
          />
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
