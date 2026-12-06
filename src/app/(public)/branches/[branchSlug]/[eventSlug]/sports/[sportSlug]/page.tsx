import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { MatchList } from '@/components/public/MatchCard';
import { Pager } from '@/components/public/Pager';
import { Empty, indexLookups, MediaImg, PageTitle, Prose } from '@/components/public/bits';
import { getPublicEvent, getPublicLookups, getPublicSport, listPublicMatches } from '@/services/public';

type Props = PageProps<'/branches/[branchSlug]/[eventSlug]/sports/[sportSlug]'>;

async function load(params: Props['params']) {
  const { branchSlug, eventSlug, sportSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  const sport = ev && (await getPublicSport(ev, sportSlug));
  return ev && sport ? { ev, sport } : null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await load(params))?.sport.name ?? 'Not found' };
}

export default async function SportPage({ params, searchParams }: Props) {
  const d = await load(params);
  if (!d) notFound();
  const { ev, sport } = d;
  const base = `/branches/${ev.branch.slug}/${ev.slug}`;
  const page = (await searchParams).page;
  const [matches, lookups] = await Promise.all([listPublicMatches(ev, { sport: String(sport._id), page }), getPublicLookups(ev)]);
  return (
    <>
      <section className="mt-5 grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] md:items-start">
        {sport.imageMediaId && (
          <MediaImg id={sport.imageMediaId} alt={sport.name} width={640} height={400} sizes="(min-width: 768px) 420px, 100vw" priority className="aspect-[8/5] w-full rounded-xl" />
        )}
        <div className={sport.imageMediaId ? '' : 'md:col-span-2'}>
          <h2 className="text-3xl font-extrabold tracking-tight">{sport.name}</h2>
          {sport.categories.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Categories">
              {sport.categories.map((c) => (
                <li key={String(c._id)}>
                  <Link
                    href={`${base}/matches?sport=${String(sport._id)}&category=${String(c._id)}`}
                    className="press inline-flex h-11 items-center rounded-full border border-border bg-white px-4 text-sm font-semibold shadow-sm hover:border-azure-600 hover:text-azure-600"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {sport.description && <div className="mt-4"><Prose text={sport.description} /></div>}
        </div>
      </section>
      {sport.rules && (
        <section>
          <PageTitle>Rules</PageTitle>
          <div className="surface p-6 md:p-7"><Prose text={sport.rules} /></div>
        </section>
      )}
      <PageTitle>Matches</PageTitle>
      {matches.items.length ? (
        <MatchList matches={matches.items} ix={indexLookups(lookups)} base={base} />
      ) : (
        <Empty title="No matches yet">Fixtures for this sport appear here once they are scheduled.</Empty>
      )}
      <Pager path={`${base}/sports/${sport.slug}`} query={{}} page={matches.page} pageSize={matches.pageSize} total={matches.total} />
    </>
  );
}
