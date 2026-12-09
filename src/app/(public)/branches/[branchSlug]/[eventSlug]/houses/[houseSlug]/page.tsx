import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MatchList } from '@/components/public/MatchCard';
import { Pager } from '@/components/public/Pager';
import { Empty, indexLookups, MediaImg, PageTitle, Prose, Swatch } from '@/components/public/bits';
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
      <section className="field enter mt-8 flex flex-wrap items-center gap-6 rounded-3xl p-6 shadow-lg md:p-10">
        <span aria-hidden className="absolute inset-y-0 left-0 w-1.5" style={{ background: house.colour }} />
        {house.logoMediaId ? (
          <MediaImg fallback={house.name.charAt(0).toUpperCase()} id={house.logoMediaId} alt={`${house.name} logo`} width={96} height={96} sizes="96px" priority className="team-logo size-24" />
        ) : null}
        <div className="min-w-0 flex-1">
          <h2 className="display flex items-center gap-3 text-5xl md:text-6xl">
            <Swatch colour={house.colour} className="size-5" />
            {house.name}
          </h2>
          <p className="mt-2 text-lg text-muted-on-navy">
            <span className="display text-3xl text-white">{house.totalPoints.toLocaleString('en-IN')}</span> points
            {rank && <span> · rank {rank} of {board.length}</span>}
          </p>
        </div>
      </section>
      {house.description && (
        <div className="mt-5">
          <Prose text={house.description} />
        </div>
      )}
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
