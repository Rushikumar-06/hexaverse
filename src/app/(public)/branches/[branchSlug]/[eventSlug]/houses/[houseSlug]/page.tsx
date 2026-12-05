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
      <section className="mt-5 flex flex-wrap items-center gap-5 rounded-2xl border border-border bg-white p-5">
        {house.logoMediaId ? (
          <MediaImg id={house.logoMediaId} alt={`${house.name} logo`} width={96} height={96} sizes="96px" priority className="size-24 shrink-0 rounded-xl" />
        ) : (
          <span aria-hidden className="size-24 shrink-0 rounded-xl ring-1 ring-navy-950/20" style={{ background: house.colour }} />
        )}
        <div className="min-w-0 flex-1">
          <h2 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight">
            {house.logoMediaId && <Swatch colour={house.colour} className="size-5" />}
            {house.name}
          </h2>
          <p className="mt-1 text-lg">
            <span className="font-extrabold">{house.totalPoints.toLocaleString('en-IN')}</span> points
            {rank && <span className="text-muted-foreground"> · rank {rank} of {board.length}</span>}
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
