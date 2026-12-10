import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MatchList } from '@/components/public/MatchCard';
import { eventDays, MatchFilters } from '@/components/public/MatchFilters';
import { Pager } from '@/components/public/Pager';
import { Empty, indexLookups, PageTitle } from '@/components/public/bits';
import { formatDay, toKolkataDate } from '@/lib/time';
import { getPublicEvent, getPublicLookups, listPublicMatches } from '@/services/public';

export const metadata: Metadata = { title: 'Matches' };

export default async function MatchesPage({ params, searchParams }: PageProps<'/branches/[branchSlug]/[eventSlug]/matches'>) {
  const { branchSlug, eventSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev) notFound();
  const base = `/branches/${ev.branch.slug}/${ev.slug}`;
  const [r, lookups] = await Promise.all([listPublicMatches(ev, await searchParams), getPublicLookups(ev)]);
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
      <PageTitle aside={<p className="text-base">{r.total === 1 ? '1 match' : `${r.total} matches`}</p>}>Matches</PageTitle>
      <MatchFilters lookups={lookups} filters={r.filters} days={eventDays(ev.startDate, ev.endDate)} action={`${base}/matches`} />
      <div className="mt-6">
        {r.items.length === 0 && (
          <Empty title={filtered ? 'No matches match these filters' : 'No matches scheduled yet'}>
            {filtered ? 'Try fewer filters, or clear them to see every match.' : 'Fixtures appear here once they are scheduled.'}
          </Empty>
        )}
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
      <Pager path={`${base}/matches`} query={r.filters} page={r.page} pageSize={r.pageSize} total={r.total} />
    </>
  );
}
