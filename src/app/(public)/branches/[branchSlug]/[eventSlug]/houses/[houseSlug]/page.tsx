import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { CountUp } from '@/components/fest/motion';
import { MatchList } from '@/components/public/MatchCard';
import { Pager } from '@/components/public/Pager';
import { Empty, HouseLogo, indexLookups, PageTitle, Prose } from '@/components/public/bits';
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
  return (
    <>
      <Link href={`${base}/houses`} className="group mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-extrabold tracking-[0.14em] text-gold uppercase hover:text-white">
        <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-1" /> All houses
      </Link>
      <section className="relative mt-2 overflow-hidden rounded-lg bg-surface p-6 ring-1 ring-white/8 md:p-8">
        <span aria-hidden className="absolute inset-x-0 top-0 h-2 ring-1 ring-white/20 ring-inset" style={{ background: house.colour }} />
        <div className="flex items-center gap-4 md:gap-5">
          <HouseLogo house={house} size={128} priority />
          <h2 className="display min-w-0 text-[clamp(2rem,7vw,4rem)] leading-none break-words">
            {house.name}
          </h2>
        </div>
        <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
          <div><dt className="text-sm font-extrabold tracking-[0.14em] text-muted uppercase">Points</dt><dd><CountUp value={house.totalPoints} className="font-display text-5xl text-gold" /></dd></div>
          {rank && <div><dt className="text-sm font-extrabold tracking-[0.14em] text-muted uppercase">Rank</dt><dd className="font-display text-5xl">{rank}<span className="text-2xl text-muted"> / {board.length}</span></dd></div>}
        </dl>
        {house.description && <div className="mt-6 text-muted"><Prose text={house.description} /></div>}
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
