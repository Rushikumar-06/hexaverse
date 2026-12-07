import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { cn } from 'cn';
import { LeaderboardTable } from '@/components/public/LeaderboardTable';
import { MatchList } from '@/components/public/MatchCard';
import { RefreshButton } from '@/components/public/RefreshButton';
import { Empty, indexLookups, MediaImg, PageTitle, Prose } from '@/components/public/bits';
import { formatKolkata } from '@/lib/time';
import { getPublicEvent, getPublicLeaderboard, getPublicLookups, getPublicToday } from '@/services/public';

type Props = PageProps<'/branches/[branchSlug]/[eventSlug]'>;
const VIEWS = [
  { id: 'now', label: 'Now' },
  { id: 'next', label: 'Next' },
  { id: 'results', label: 'Results' },
] as const;
type View = (typeof VIEWS)[number]['id'];

const EMPTY: Record<View, [string, string]> = {
  now: ['Nothing live right now', 'Check Next for the coming matches.'],
  next: ['No upcoming matches', 'New fixtures appear here once they are scheduled.'],
  results: ['No results yet', 'Winners appear here when matches finish.'],
};

export default async function EventTodayPage({ params, searchParams }: Props) {
  const { branchSlug, eventSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev) notFound();
  const base = `/branches/${ev.branch.slug}/${ev.slug}`;
  const [today, lookups, board] = await Promise.all([getPublicToday(ev), getPublicLookups(ev), getPublicLeaderboard(ev)]);
  const asked = (await searchParams).view;
  // Open on what matters most: live matches, else the next ones, else results.
  const view: View = VIEWS.some((v) => v.id === asked)
    ? (asked as View)
    : today.counts.now ? 'now' : today.counts.next || !today.counts.results ? 'next' : 'results';
  const list = today[view];
  const more = today.counts[view] - list.length;
  const statusFilter = { now: 'ongoing', next: 'upcoming', results: 'completed' }[view];

  return (
    <>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-10">
        <div>
          <nav aria-label="Match view" className="mt-8 grid grid-cols-3 gap-1 rounded-full border border-border bg-white p-1.5 shadow-sm">
            {VIEWS.map((v) => (
              <Link
                key={v.id}
                href={`${base}?view=${v.id}`}
                aria-current={view === v.id ? 'true' : undefined}
                className={cn(
                  'press flex h-12 items-center justify-center gap-2 rounded-full text-sm font-bold transition-colors duration-300 md:text-base',
                  view === v.id ? 'bg-navy-950 text-white shadow-md' : 'text-navy-800 hover:bg-navy-50',
                )}
              >
                {v.label}
                <span
                  className={cn(
                    'min-w-7 rounded-full px-2 text-sm leading-6',
                    v.id === 'now' && today.counts.now ? 'bg-live-400 text-navy-950' : view === v.id ? 'bg-white/15' : 'bg-navy-100',
                  )}
                >
                  {today.counts[v.id]}
                </span>
              </Link>
            ))}
          </nav>
          <div className="mt-4 flex flex-wrap items-center gap-3 px-2">
            <p className="text-sm text-muted-foreground">As of {formatKolkata(new Date())}.</p>
            <RefreshButton />
          </div>

          <div className="mt-5">
            {list.length ? (
              <MatchList matches={list} ix={indexLookups(lookups)} base={base} cols="md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2" />
            ) : (
              <Empty title={EMPTY[view][0]}>{EMPTY[view][1]}</Empty>
            )}
            {more > 0 && (
              <Link href={`${base}/matches?status=${statusFilter}`} className="group mt-5 inline-flex h-11 items-center gap-2 text-base font-bold text-primary">
                <span className="draw">See all {today.counts[view]}</span> <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            )}
          </div>
        </div>

        {board.length > 0 && (
          <section className="mt-12 lg:mt-0">
            <PageTitle
              className="lg:mt-8"
              aside={
                <Link href={`${base}/leaderboard`} className="group inline-flex h-11 items-center gap-2 text-base font-bold text-primary">
                  <span className="draw">Full standings</span> <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
                </Link>
              }
            >
              Standings
            </PageTitle>
            <LeaderboardTable rows={board} base={base} limit={3} />
            <p className="mt-1 text-sm text-muted-foreground">Equal points: the house that reached the total first ranks higher.</p>
          </section>
        )}
      </div>

      {(ev.description || ev.bannerMediaId) && (
        <section>
          <PageTitle>About this event</PageTitle>
          <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-start">
            {ev.bannerMediaId && (
              <MediaImg id={ev.bannerMediaId} alt={`${ev.name} banner`} width={1280} height={720} sizes="(min-width: 768px) 440px, 100vw" className="aspect-video w-full rounded-2xl shadow-lg" />
            )}
            {ev.description && <Prose text={ev.description} />}
          </div>
        </section>
      )}
    </>
  );
}
