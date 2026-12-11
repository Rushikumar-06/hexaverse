import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, Crown, Medal, Shield } from 'lucide-react';
import { LiveDot, Rise } from '@/components/fest/motion';
import { Chip, GoldButton, PosterHero } from '@/components/fest/Poster';
import { LeaderboardTable } from '@/components/public/LeaderboardTable';
import { dateRange, Empty, HouseLogo, Lifecycle, MediaImg } from '@/components/public/bits';
import { LinkPending } from '@/components/public/LinkPending';
import { toKolkataDate } from '@/lib/time';
import { getPublicBranch, getPublicLeaderboard, getPublicLookups, getPublicToday } from '@/services/public';

type Props = PageProps<'/branches/[branchSlug]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getPublicBranch((await params).branchSlug);
  return { title: r?.branch.name ?? 'Not found', description: r?.branch.description?.slice(0, 160) || undefined };
}

const GROUPS = [
  { status: 'ongoing', title: 'On now' },
  { status: 'upcoming', title: 'Coming up' },
  { status: 'completed', title: 'Past events' },
] as const;

type Branch = NonNullable<Awaited<ReturnType<typeof getPublicBranch>>>['branch'];
type BranchEvent = NonNullable<Awaited<ReturnType<typeof getPublicBranch>>>['events'][number];
type Stats = { houses: number; sports: number; leader: Awaited<ReturnType<typeof getPublicLeaderboard>>[number]['house'] | null };

const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** "Day 2 of 4", "Starts in 3 days", "3-day fest": where the event sits relative to today (Kolkata). */
function timing(e: BranchEvent, today: string) {
  const length = days(e.startDate, e.endDate) + 1;
  if (e.lifecycleStatus === 'ongoing' && today >= e.startDate && today <= e.endDate) return `Day ${days(e.startDate, today) + 1} of ${length}`;
  if (e.lifecycleStatus === 'upcoming' && today <= e.startDate) {
    const n = days(today, e.startDate);
    return n === 0 ? 'Starts today' : n === 1 ? 'Starts tomorrow' : `Starts in ${n} days`;
  }
  return `${length}-day fest`;
}

function EventCard({ e, stats, slug, today }: { e: BranchEvent; stats: Stats; slug: string; today: string }) {
  const live = e.lifecycleStatus === 'ongoing';
  const { leader } = stats;
  return (
    <Link
      href={`/branches/${slug}/${e.slug}`}
      className={`tap group relative flex h-full flex-col overflow-hidden rounded-lg bg-surface ring-1 hover:ring-gold/50 ${live ? 'ring-gold/40' : 'ring-white/8'}`}
    >
      {e.bannerMediaId && (
        <MediaImg id={e.bannerMediaId} alt="" width={1280} height={540} sizes="(min-width: 768px) 560px, 100vw" className="aspect-[21/9] w-full object-cover opacity-90 transition-opacity group-hover:opacity-100" />
      )}
      <span className="flex flex-1 flex-col p-5">
        <span className="flex-1">
        <span className="flex items-start justify-between gap-4">
          <span className="display block min-w-0 text-3xl leading-[0.95] break-words text-balance md:text-4xl">{e.name}</span>
          <ArrowUpRight aria-hidden className="size-9 shrink-0 rounded-full bg-raised p-2 text-gold transition-colors group-hover:bg-gold group-hover:text-on-gold" />
        </span>
        <span className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-bold text-muted">
          <Lifecycle status={e.lifecycleStatus} />
          {dateRange(e.startDate, e.endDate)}
          <span className={live ? 'text-gold' : undefined}>· {timing(e, today)}</span>
        </span>
        {e.description && <span className="mt-3 line-clamp-2 block text-base text-muted">{e.description}</span>}
        </span>
        <span className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/8 pt-4 text-sm font-bold text-muted [&>span]:inline-flex [&>span]:items-center [&>span]:gap-1.5 [&_svg]:size-4">
          <span><Shield aria-hidden />{plural(stats.houses, 'house')}</span>
          <span><Medal aria-hidden />{plural(stats.sports, 'sport')}</span>
          {leader && e.lifecycleStatus !== 'upcoming' && (
            <span className="text-white">
              <Crown aria-hidden className="text-gold" />
              {e.lifecycleStatus === 'completed' ? 'Champion' : 'Leading'}
              <HouseLogo house={leader} size={20} />
              {leader.name}
            </span>
          )}
        </span>
      </span>
      <LinkPending />
    </Link>
  );
}

/** The one event a visitor most likely came for: the live one, else the next to start. */
async function Spotlight({ e, branch, today }: { e: BranchEvent; branch: Branch; today: string }) {
  const ev = { ...e, branch };
  const [board, lookups, now] = await Promise.all([getPublicLeaderboard(ev), getPublicLookups(ev), getPublicToday(ev)]);
  const base = `/branches/${branch.slug}/${e.slug}`;
  const live = e.lifecycleStatus === 'ongoing';
  const facts = [
    { label: 'Houses', value: lookups.houses.length },
    { label: 'Sports', value: lookups.sports.length },
    { label: live ? 'Live now' : 'Fixtures', value: live ? now.counts.now : now.counts.next },
    { label: 'Results', value: now.counts.results },
  ];
  return (
    <Rise as="section" className="mb-14">
      <div className={`overflow-hidden rounded-lg bg-surface ring-1 ${live ? 'ring-gold/40' : 'ring-white/8'} lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]`}>
        <div className="p-5 md:p-8">
          <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-bold tracking-[0.16em] text-gold uppercase">
            {live ? <><LiveDot />Happening now</> : 'Up next'}
            <span className="text-muted">· {timing(e, today)}</span>
          </p>
          <h2 className="display mt-3 text-[clamp(2.5rem,7vw,4.5rem)] leading-[0.92] break-words text-balance"><Link href={base} className="hover:text-gold">{e.name}</Link></h2>
          <p className="mt-3 inline-flex items-center gap-2 text-base font-bold text-muted"><CalendarDays aria-hidden className="size-4" />{dateRange(e.startDate, e.endDate)}</p>
          {e.description && <p className="mt-4 line-clamp-3 max-w-[60ch] text-base leading-relaxed whitespace-pre-wrap text-muted">{e.description}</p>}
          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="rounded-lg bg-raised px-4 py-3">
                <dt className="text-xs font-bold tracking-[0.14em] text-muted uppercase">{f.label}</dt>
                <dd className="font-display text-3xl tabular-nums">{f.value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-2">
            <GoldButton href={base}>Open event <ArrowRight aria-hidden /></GoldButton>
            <Chip href={`${base}/matches`}>Matches</Chip>
            <Chip href={`${base}/leaderboard`}>Standings</Chip>
          </div>
        </div>
        <div className="border-t border-white/8 p-5 md:p-6 lg:border-t-0 lg:border-l">
          {e.bannerMediaId && (
            <MediaImg id={e.bannerMediaId} alt={`${e.name} banner`} width={1280} height={720} sizes="(min-width: 1024px) 460px, 100vw" priority className="mb-5 aspect-video w-full rounded-lg object-cover" />
          )}
          <p className="mb-2 text-xs font-bold tracking-[0.14em] text-muted uppercase">Standings</p>
          {board.length ? <LeaderboardTable rows={board} base={base} limit={3} compact /> : <p className="text-base text-muted">Houses appear here once they are announced.</p>}
        </div>
      </div>
    </Rise>
  );
}

const PAST_VISIBLE = 6;

export default async function BranchPage({ params }: Props) {
  const r = await getPublicBranch((await params).branchSlug);
  if (!r) notFound();
  const { branch, events } = r;
  const today = toKolkataDate(new Date());
  const by = (s: string) => events.filter((e) => e.lifecycleStatus === s);
  const [ongoing, upcoming, completed] = [by('ongoing'), by('upcoming'), by('completed')];
  // Events are newest first, so the soonest upcoming one is last.
  const spot = ongoing[0] ?? upcoming.at(-1);

  // ponytail: two cached reads per event; cap like PAST_VISIBLE if a branch ever lists hundreds.
  const stats = new Map(await Promise.all(events.map(async (e): Promise<[string, Stats]> => {
    const ev = { ...e, branch };
    const [board, lookups] = await Promise.all([getPublicLeaderboard(ev), getPublicLookups(ev)]);
    const top = board[0]?.house;
    return [String(e._id), { houses: board.length, sports: lookups.sports.length, leader: top && top.totalPoints > 0 ? top : null }];
  })));

  const seasons = new Set(events.map((e) => e.startDate.slice(0, 4)));
  const facts = [
    { label: events.length === 1 ? 'event' : 'events', value: events.length, show: true },
    { label: 'live', value: ongoing.length, show: ongoing.length > 0, gold: true },
    { label: 'upcoming', value: upcoming.length, show: upcoming.length > 0 },
    { label: 'completed', value: completed.length, show: completed.length > 0 },
    { label: 'seasons', value: seasons.size, show: seasons.size > 1 },
  ].filter((f) => f.show);

  const card = (e: BranchEvent) => <EventCard e={e} stats={stats.get(String(e._id))!} slug={branch.slug} today={today} />;

  return (
    <main className="flex-1">
      <PosterHero
        compact
        eyebrow={
          <>
            <Link href="/branches" className="group -ml-1 inline-flex min-h-11 items-center gap-1 hover:text-white">
              <ChevronLeft aria-hidden className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
              All branches
            </Link>
            {ongoing.length > 0 && <span className="inline-flex items-center gap-2 text-white"><LiveDot />{ongoing.length} live</span>}
          </>
        }
        lines={[branch.name]}
        sub={branch.description ? <span className="whitespace-pre-wrap">{branch.description}</span> : undefined}
      >
        <div className="mt-5 flex flex-wrap items-center gap-x-8 gap-y-3">
          {branch.logoMediaId && (
            <MediaImg fallback={branch.name.charAt(0).toUpperCase()} id={branch.logoMediaId} alt="" width={56} height={56} sizes="56px" priority className="team-logo size-14" />
          )}
          {events.length > 0 && (
            <dl className="flex flex-wrap gap-x-7 gap-y-2 text-sm">
              {facts.map((f) => (
                <div key={f.label} className="flex items-baseline gap-2">
                  <dd className={`font-display text-3xl tabular-nums ${f.gold ? 'text-gold' : ''}`}>{f.value}</dd>
                  <dt className="inline-flex items-center gap-2 font-bold tracking-[0.14em] text-muted uppercase">{f.gold && <LiveDot />}{f.label}</dt>
                </div>
              ))}
            </dl>
          )}
        </div>
      </PosterHero>
      <div className="mx-auto w-full max-w-6xl px-4 py-12 md:px-6 md:py-16">
        {!events.length && <Empty title="No events published yet">Check back once the branch publishes its fest schedule.</Empty>}
        {spot && <Spotlight e={spot} branch={branch} today={today} />}
        {GROUPS.map(({ status, title }) => {
          const list = { ongoing, upcoming, completed }[status].filter((e) => e !== spot);
          if (!list.length) return null;
          // Long seasons grow Past events without bound; show the latest few, disclose the rest.
          const capped = status === 'completed' && list.length > PAST_VISIBLE;
          const shown = capped ? list.slice(0, PAST_VISIBLE) : list;
          const rest = capped ? list.slice(PAST_VISIBLE) : [];
          return (
            <section key={status} className="mb-14">
              <h2 className="display mb-6 flex items-center gap-3 text-4xl md:text-5xl">
                {status === 'ongoing' && <LiveDot className="text-gold" />}
                {spot?.lifecycleStatus === status ? `More ${title.toLowerCase()}` : title}
                <span className="font-sans text-base font-bold text-muted tabular-nums">{list.length}</span>
              </h2>
              <ul className="grid gap-5 md:grid-cols-2 md:gap-6">
                {shown.map((e, i) => <Rise as="li" key={String(e._id)} delay={Math.min(i, 6) * 0.06}>{card(e)}</Rise>)}
              </ul>
              {rest.length > 0 && (
                <details className="mt-5 rounded-lg bg-surface px-5 py-4 ring-1 ring-white/6">
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm font-extrabold tracking-[0.14em] uppercase hover:text-gold">
                    Show all {list.length} past events
                  </summary>
                  <ul className="mt-4 grid gap-5 md:grid-cols-2 md:gap-6">
                    {rest.map((e) => <li key={String(e._id)}>{card(e)}</li>)}
                  </ul>
                </details>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
