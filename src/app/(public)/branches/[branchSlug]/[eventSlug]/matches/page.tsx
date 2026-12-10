import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { chipClass, GoldButton } from '@/components/fest/Poster';
import { MatchBrackets } from '@/components/public/MatchBrackets';
import { MatchList } from '@/components/public/MatchCard';
import { eventDays, matchHref, MatchFilters, type MatchLayout } from '@/components/public/MatchFilters';
import { Pager } from '@/components/public/Pager';
import { Empty, indexLookups, PageTitle } from '@/components/public/bits';
import { formatDay, toKolkataDate } from '@/lib/time';
import { getPublicBracketFixtures, getPublicEvent, getPublicLookups, listPublicMatches } from '@/services/public';

export const metadata: Metadata = { title: 'Matches' };

function LayoutLinks({ active, path, query, className }: { active: MatchLayout; path: string; query: Record<string, string | undefined>; className?: string }) {
  return (
    <nav aria-label="Match layout" className={`gap-2 ${className ?? 'flex'}`}>
      {(['bracket', 'list'] as const).map((view) => (
        <Link key={view} href={matchHref(path, { ...query, view })} aria-current={active === view ? 'page' : undefined} className={chipClass(active === view)}>
          {view === 'bracket' ? 'Bracket' : 'List'}
        </Link>
      ))}
    </nav>
  );
}

export default async function MatchesPage({ params, searchParams }: PageProps<'/branches/[branchSlug]/[eventSlug]/matches'>) {
  const { branchSlug, eventSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev) notFound();
  const base = `/branches/${ev.branch.slug}/${ev.slug}`;
  const path = `${base}/matches`;
  const search = await searchParams;
  const view = search.view === 'bracket' || search.view === 'list' ? search.view : undefined;
  const [r, lookups] = await Promise.all([listPublicMatches(ev, search), getPublicLookups(ev)]);
  const fixtures = view !== 'list' && r.items.some((m) => m.slot) ? await getPublicBracketFixtures(ev) : [];
  const layoutQuery = { ...r.filters, page: r.page > 1 ? String(r.page) : undefined };
  const ix = indexLookups(lookups);
  // Group the page's matches by Kolkata calendar day.
  const days = new Map<string, typeof r.items>();
  for (const m of r.items) {
    const d = toKolkataDate(new Date(m.scheduledAt));
    days.set(d, [...(days.get(d) ?? []), m]);
  }
  const filtered = Object.values(r.filters).some(Boolean);
  return (
    <>
      <PageTitle>Matches</PageTitle>
      <div className="mb-4">
        {view ? <LayoutLinks active={view} path={path} query={layoutQuery} /> : (
          <>
            <LayoutLinks active="list" path={path} query={layoutQuery} className="flex md:hidden" />
            <LayoutLinks active="bracket" path={path} query={layoutQuery} className="hidden md:flex" />
          </>
        )}
      </div>
      <MatchFilters lookups={lookups} filters={r.filters} days={eventDays(ev.startDate, ev.endDate)} action={path} view={view} total={r.total} />
      <div className="mt-6">
        {r.items.length === 0 && (
          <Empty title={filtered ? 'No matches match these filters' : 'No matches scheduled yet'}>
            {filtered
              ? <GoldButton href={matchHref(path, { view })} className="mt-2">Clear filters</GoldButton>
              : 'Fixtures appear here once they are scheduled.'}
          </Empty>
        )}
        {view !== 'list' && r.items.length > 0 && (
          <div className={view === 'bracket' ? undefined : 'hidden md:block'}>
            <MatchBrackets key={r.filters.house} matches={r.items} fixtures={fixtures} ix={ix} base={base} house={r.filters.house} />
          </div>
        )}
        {view !== 'bracket' && (
          <div className={view === 'list' ? undefined : 'md:hidden'}>
            {[...days].map(([day, matches]) => (
              <section key={day} className="mb-8">
                {/* Sticks under the site header (and the section tabs on md+) while its day scrolls by. */}
                <h3 className="sticky top-16 z-20 -mx-4 mb-4 flex items-center gap-3 bg-ground/95 px-4 py-3 text-sm font-extrabold tracking-[0.16em] text-gold uppercase backdrop-blur md:top-[121px] md:-mx-6 md:px-6">
                  {formatDay(day)}
                  <span aria-hidden className="h-px flex-1 bg-white/10" />
                </h3>
                <MatchList matches={matches} ix={ix} base={base} />
              </section>
            ))}
          </div>
        )}
      </div>
      <Pager path={path} query={{ ...r.filters, view }} page={r.page} pageSize={r.pageSize} total={r.total} />
    </>
  );
}
