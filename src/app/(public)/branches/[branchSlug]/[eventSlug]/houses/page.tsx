import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Empty, MediaImg, PageTitle, Swatch } from '@/components/public/bits';
import { getPublicEvent, getPublicLeaderboard } from '@/services/public';

export const metadata: Metadata = { title: 'Houses' };

export default async function HousesPage({ params }: PageProps<'/branches/[branchSlug]/[eventSlug]/houses'>) {
  const { branchSlug, eventSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev) notFound();
  const rows = await getPublicLeaderboard(ev);
  const base = `/branches/${ev.branch.slug}/${ev.slug}`;
  return (
    <>
      <PageTitle>Houses</PageTitle>
      {!rows.length && <Empty title="No houses yet">Houses appear here once the event team adds them.</Empty>}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {rows.map(({ rank, house }) => (
          <li key={String(house._id)}>
            <Link
              href={`${base}/houses/${house.slug}`}
              className="block overflow-hidden rounded-xl border border-border bg-white transition-[border-color,box-shadow] duration-150 hover:border-azure-600 hover:shadow-[0_2px_8px_rgb(1_25_49/0.08)]"
            >
              {house.logoMediaId ? (
                <MediaImg id={house.logoMediaId} alt="" width={320} height={200} sizes="(min-width: 768px) 300px, 50vw" className="aspect-[8/3] w-full" />
              ) : (
                <span aria-hidden className="block aspect-[8/3] w-full" style={{ background: house.colour }} />
              )}
              <span className="flex items-center gap-2 px-3 pt-3 text-lg font-bold">
                <Swatch colour={house.colour} />
                <span className="truncate">{house.name}</span>
              </span>
              <span className="block px-3 pb-3 text-sm text-muted-foreground">
                Rank {rank} · {house.totalPoints.toLocaleString('en-IN')} points
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
