import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { chipClass } from '@/components/fest/Poster';
import { MatchList } from '@/components/public/MatchCard';
import { Pager } from '@/components/public/Pager';
import { Empty, indexLookups, MediaImg, PageTitle, Prose } from '@/components/public/bits';
import { CATEGORIES } from '@/lib/utils';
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
      <Link href={`${base}/sports`} className="group mt-6 inline-flex min-h-11 items-center gap-2 text-sm font-extrabold tracking-[0.14em] text-gold uppercase hover:text-white">
        <ArrowLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-1" /> All sports
      </Link>
      <section className="relative isolate mt-2 overflow-hidden rounded-lg bg-surface ring-1 ring-white/8">
        {sport.imageMediaId && (
          <div className="absolute inset-y-0 right-0 -z-10 w-full md:w-3/5">
            <MediaImg id={sport.imageMediaId} alt={sport.name} width={1280} height={720} sizes="(min-width: 768px) 60vw, 100vw" priority className="size-full object-cover opacity-40 md:opacity-80" />
            <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-surface via-surface/60 to-transparent" />
          </div>
        )}
        <div className="p-6 md:p-10">
          <p className="text-sm font-extrabold tracking-[0.16em] text-gold uppercase">{sport.participation === 'solo' ? 'Individual' : 'Team'} sport</p>
          <h2 className="display mt-2 text-[clamp(2.75rem,8vw,5rem)] leading-[0.92] break-words text-balance">{sport.name}</h2>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Categories">
            {Object.entries(CATEGORIES).map(([c, label]) => (
              <li key={c}><Link href={`${base}/matches?sport=${String(sport._id)}&category=${c}`} className={chipClass()}>{label}</Link></li>
            ))}
          </ul>
        </div>
        {sport.description && <div className="border-t border-white/8 px-6 py-5 text-muted md:px-10"><Prose text={sport.description} /></div>}
      </section>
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
