import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { CountUp } from '@/components/fest/motion';
import { MatchList } from '@/components/public/MatchCard';
import { Pager } from '@/components/public/Pager';
import { Empty, indexLookups, MediaImg, PageTitle, Prose, Swatch } from '@/components/public/bits';
import { LazyScene } from '@/components/three/LazyScene';
import { getPublicEvent, getPublicHouse, getPublicLeaderboard, getPublicLookups, listPublicMatches } from '@/services/public';

type Props = PageProps<'/branches/[branchSlug]/[eventSlug]/houses/[houseSlug]'>;

async function load(params: Props['params']) {
  const { branchSlug, eventSlug, houseSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  const house = ev && (await getPublicHouse(ev, houseSlug));
  return ev && house ? { ev, house } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await load(params))?.house.name ?? 'Not found' };
}

export default async function HousePage({ params, searchParams }: Props) {
  const d = await load(params);
  if (!d) notFound();
  const { ev, house } = d;
  const base = `/branches/${ev.branch.slug}/${ev.slug}`;
  const page = (await searchParams).page;
  const [matches, lookups, board] = await Promise.all([
    listPublicMatches(ev, { house: String(house._id), page }),
    getPublicLookups(ev),
    getPublicLeaderboard(ev),
  ]);
  const rank = board.find((r) => String(r.house._id) === String(house._id))?.rank;
  const logoUrl = house.logoMediaId ? `/api/public/media/${String(house.logoMediaId)}?w=640` : null;
  const fallback = house.logoMediaId ? (
    <MediaImg fallback={house.name.charAt(0).toUpperCase()} id={house.logoMediaId} alt="" width={192} height={192} sizes="192px" priority className="team-logo m-auto size-40 md:size-48" />
  ) : (
    <span className="m-auto grid size-40 place-items-center rounded-[2rem] ring-1 ring-white/20 md:size-48" style={{ background: house.colour }}>
      <span className="rounded-lg bg-ground/70 px-4 font-display text-7xl text-white">{house.name.charAt(0).toUpperCase()}</span>
    </span>
  );
  return (
    <>
      <Link href={`${base}/houses`} className="group mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-extrabold tracking-[0.14em] text-gold uppercase hover:text-white">
        <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-1" /> All houses
      </Link>
      <section className="relative mt-2 grid overflow-hidden rounded-lg bg-surface ring-1 ring-white/8 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-center">
        <span aria-hidden className="absolute inset-x-0 top-0 h-2 ring-1 ring-white/20 ring-inset" style={{ background: house.colour }} />
        <div className="order-2 min-w-0 p-6 md:order-1 md:p-10">
          <h2 className="display flex items-center gap-3 text-[clamp(2.75rem,8vw,5rem)] leading-[0.92] break-words">
            <Swatch colour={house.colour} className="size-5" />
            <span className="min-w-0">{house.name}</span>
          </h2>
          <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
            <div><dt className="text-sm font-extrabold tracking-[0.14em] text-muted uppercase">Points</dt><dd><CountUp value={house.totalPoints} className="font-display text-5xl text-gold" /></dd></div>
            {rank && <div><dt className="text-sm font-extrabold tracking-[0.14em] text-muted uppercase">Rank</dt><dd className="font-display text-5xl">{rank}<span className="text-2xl text-muted"> / {board.length}</span></dd></div>}
          </dl>
          {house.description && <div className="mt-6 text-muted"><Prose text={house.description} /></div>}
        </div>
        <LazyScene
          scene="badge"
          label={`${house.name} badge`}
          props={{ colour: house.colour, logoUrl, name: house.name }}
          className="order-1 flex h-56 md:order-2 md:h-80"
          fallback={<span className="flex h-full w-full">{fallback}</span>}
        />
      </section>
      <PageTitle>Matches</PageTitle>
      {matches.items.length ? (
        <MatchList matches={matches.items} ix={indexLookups(lookups)} base={base} />
      ) : (
        <Empty title="No matches yet">This house&apos;s fixtures appear here once they are scheduled.</Empty>
      )}
      <Pager path={`${base}/houses/${house.slug}`} query={{}} page={matches.page} pageSize={matches.pageSize} total={matches.total} />
    </>
  );
}
