import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Trophy } from 'lucide-react';
import { LiveDot } from '@/components/fest/motion';
import { Chip, chipClass, GoldButton, Panel } from '@/components/fest/Poster';
import { SportIcon } from '@/components/fest/SportIcon';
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

  const ix = indexLookups(lookups);
  const TITLE: Record<View, React.ReactNode> = { now: 'Live now', next: 'Up next', results: 'Results' };

  return (
    <>
      {lookups.sports.length > 0 && (
        <nav aria-label="Sports" className="-mx-4 mt-6 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
          <ul className="flex gap-2">
            {lookups.sports.map((s) => (
              <li key={String(s._id)}><Chip href={`${base}/sports/${s.slug}`} icon={<SportIcon name={s.name} />}>{s.name}</Chip></li>
            ))}
          </ul>
        </nav>
      )}
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-8">
        <div>
          <nav aria-label="Match view" className="mt-6 flex flex-wrap gap-2">
            {VIEWS.map((v) => (
              <Link key={v.id} href={`${base}?view=${v.id}`} aria-current={view === v.id ? 'true' : undefined} className={chipClass(view === v.id)}>
                {v.id === 'now' && today.counts.now > 0 && <LiveDot className={view === v.id ? 'text-on-gold' : 'text-gold'} />}
                {v.label}
                <span className={cn('min-w-7 rounded-full px-2 text-center text-xs leading-6 tabular-nums', view === v.id ? 'bg-on-gold/15' : 'bg-white/10')}>
                  {today.counts[v.id]}
                </span>
              </Link>
            ))}
          </nav>

          <Panel
            className="mt-5 bg-surface"
            title={TITLE[view]}
            icon={view === 'now' && today.counts.now ? <LiveDot /> : undefined}
            action={<RefreshButton />}
          >
            <p className="-mt-2 mb-4 text-sm text-muted">As of {formatKolkata(new Date())}.</p>
            {list.length ? (
              <MatchList matches={list} ix={ix} base={base} cols="md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2" />
            ) : (
              <Empty title={EMPTY[view][0]}>{EMPTY[view][1]}</Empty>
            )}
            {more > 0 && (
              <Link href={`${base}/matches?status=${statusFilter}`} className="group mt-5 inline-flex h-11 items-center gap-2 text-base font-bold text-gold">
                See all {today.counts[view]} <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Link>
            )}
          </Panel>
        </div>

        {board.length > 0 && (
          <aside className="mt-8 lg:mt-[4.25rem]">
            <Panel title="Standings" icon={<Trophy className="size-6" aria-hidden />} className="bg-surface lg:sticky lg:top-36">
              <LeaderboardTable rows={board} base={base} limit={3} compact />
              <p className="mt-3 text-sm text-muted">Equal points: the house that reached the total first ranks higher.</p>
              <GoldButton href={`${base}/leaderboard`} className="mt-4 w-full">Full standings <ArrowRight aria-hidden /></GoldButton>
            </Panel>
          </aside>
        )}
      </div>

      {(ev.description || ev.bannerMediaId) && (
        <section>
          <PageTitle>About this event</PageTitle>
          <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:items-start">
            {ev.bannerMediaId && (
              <MediaImg id={ev.bannerMediaId} alt={`${ev.name} banner`} width={1280} height={720} sizes="(min-width: 768px) 440px, 100vw" className="aspect-video w-full rounded-lg object-cover" />
            )}
            {ev.description && <Prose text={ev.description} />}
          </div>
        </section>
      )}
    </>
  );
}
