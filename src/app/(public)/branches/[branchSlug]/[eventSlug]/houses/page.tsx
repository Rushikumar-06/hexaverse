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
      <ul className="deal grid grid-cols-2 gap-4 md:grid-cols-3">
        {rows.map(({ rank, house }) => (
          <li key={String(house._id)}>
            <Link
              href={`${base}/houses/${house.slug}`}
              className="surface lift group block overflow-hidden"
            >
              {house.logoMediaId ? (
                <span className="block h-36 border-b border-hairline bg-white p-2 md:h-44 md:p-3">
                  <MediaImg fallback={house.name.charAt(0).toUpperCase()} id={house.logoMediaId} alt="" width={176} height={176} sizes="176px" className="h-full w-full bg-white object-contain" />
                </span>
              ) : (
                <span aria-hidden className="relative block h-36 w-full overflow-hidden border-b border-hairline md:h-44" style={{ background: house.colour }}><span className="display absolute right-3 -bottom-4 text-8xl text-white/30">{house.name.charAt(0)}</span><span className="absolute inset-0 bg-[linear-gradient(135deg,rgb(255_255_255/0.2),transparent_55%)]" /></span>
              )}
              <span className="display flex items-center gap-2 px-4 pt-4 text-2xl">
                <Swatch colour={house.colour} />
                <span className="truncate">{house.name}</span>
              </span>
              <span className="block px-4 pb-4 text-sm text-muted-foreground">
                Rank {rank} · {house.totalPoints.toLocaleString('en-IN')} points
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
