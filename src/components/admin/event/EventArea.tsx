import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowRight, CalendarRange, EyeOff, ExternalLink, Plus, Settings2, Shield, Swords, Trophy, Volleyball } from 'lucide-react';
import { cn } from 'cn';
import { Page } from '../Shell';
import { ScopeBar } from '../ScopeBar';
import { buttonVariants } from '@/components/ui/button';
import { AppError } from '@/lib/errors';
import { formatDay } from '@/lib/time';
import { Branch } from '@/models';
import { getEventForAdmin, listEvents } from '@/services/events';
import { assertBranch, type Actor } from '@/services/guard';
import { StatusBadge, Visibility } from './bits';
import { DeleteEvent, EventForm } from './EventForm';
import { HousesSection, SportsSection } from './MasterSections';
import { LeaderboardSection, MatchesSection } from './CompetitionSections';

const SECTIONS = {
  settings: 'Settings', houses: 'Houses', sports: 'Sports',
  matches: 'Matches', leaderboard: 'Leaderboard',
} as const;
type Section = keyof typeof SECTIONS;
/** Tabs in two groups: what changes during the fest first, one-time setup after. */
const GROUPS: { label: string; tabs: { id: Section; icon: typeof Swords }[] }[] = [
  { label: 'During the fest', tabs: [{ id: 'matches', icon: Swords }, { id: 'leaderboard', icon: Trophy }] },
  { label: 'Setup', tabs: [{ id: 'houses', icon: Shield }, { id: 'sports', icon: Volleyball }, { id: 'settings', icon: Settings2 }] },
];
const VOLUNTEER_SECTIONS: Section[] = ['matches', 'leaderboard'];
type Crumb = { label: string; href?: string };
type Search = Record<string, string | string[] | undefined>;

const or404 = <T,>(p: Promise<T>) => p.catch((e) => (e instanceof AppError && e.status === 404 ? notFound() : Promise.reject(e)));

/**
 * The whole event workspace, shared by both admin roles (§7). `base` is the events list URL for the role;
 * `rest` is what follows it: [] list, ['new'], [eventId], [eventId, section].
 */
export async function EventArea({ actor, branchId, base, rest, crumbs, search }: { actor: Actor; branchId: string; base: string; rest: string[]; crumbs: (branchName: string) => Crumb[]; search: Search }) {
  assertBranch(actor, branchId, actor.role === 'volunteer' ? rest[0] : undefined);
  const branch = await or404(Branch.findOne({ _id: branchId, deletionState: 'active' }).select('name slug').lean().then((b) => b ?? notFound()));
  const publicPath = `/branches/${branch.slug}`;
  const eventsCrumb = { label: 'Events', href: base };
  const trail = crumbs(branch.name);

  if (rest.length === 0) {
    const events = await listEvents(actor, branchId);
    return (
      <>
        <ScopeBar items={[...trail, { label: 'Events' }]} />
        <Page title={`${branch.name} events`} action={<Link href={`${base}/new`} className={buttonVariants()}><Plus aria-hidden />New event</Link>}>
          <EventList events={events} base={base} />
        </Page>
      </>
    );
  }
  if (rest.length === 1 && rest[0] === 'new') {
    return (
      <>
        <ScopeBar items={[...trail, eventsCrumb, { label: 'New event' }]} />
        <Page title="New event">
          <p className="mb-6 max-w-prose text-muted">Events start as drafts, hidden from the public. Add houses, sports and matches, then publish from Settings.</p>
          <EventForm branchId={branchId} base={base} publicPath={publicPath} />
        </Page>
      </>
    );
  }
  const [eventId, section = ''] = rest;
  if (rest.length > 2 || (rest.length === 2 && !(section in SECTIONS))) notFound();
  const ev = await or404(getEventForAdmin(actor, branchId, eventId));
  const volunteer = actor.role === 'volunteer';
  // Opening an event lands where the work is: the match list once it is public, setup while it is a draft.
  // Volunteers only update matches and points, so setup sections send them to matches.
  if (rest.length === 1 || (volunteer && !VOLUNTEER_SECTIONS.includes(section as Section)))
    redirect(`${base}/${eventId}/${volunteer || ev.publicationState === 'published' ? 'matches' : 'settings'}`);
  const groups = volunteer ? GROUPS.filter((g) => g.tabs.every((t) => VOLUNTEER_SECTIONS.includes(t.id))) : GROUPS;
  const path = `${base}/${eventId}`;
  const api = `/api/admin/branches/${branchId}/events/${eventId}`;
  const props = { actor, branchId, eventId, api, published: !!ev.firstPublishedAt };

  return (
    <>
      <ScopeBar items={[...trail, eventsCrumb, { label: ev.name, href: `${path}/${volunteer ? 'matches' : 'settings'}` }, { label: SECTIONS[section as Section] }]} />
      <Page title={ev.name}>
        <p className="-mt-2 mb-6 flex flex-wrap items-center gap-x-2 text-sm text-muted">
          <Visibility state={ev.publicationState} />
          <StatusBadge status={ev.lifecycleStatus} />
          <span className="inline-flex items-center gap-1.5"><CalendarRange aria-hidden className="size-4" />{ev.startDate === ev.endDate ? formatDay(ev.startDate) : `${formatDay(ev.startDate)} – ${formatDay(ev.endDate)}`}</span>
          {ev.publicationState === 'published' && (
            <Link href={`${publicPath}/${ev.slug}`} target="_blank" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-gold underline-offset-4 hover:underline sm:ml-auto">
              <ExternalLink aria-hidden className="size-4" />Public page<span className="sr-only"> (opens in a new tab)</span>
            </Link>
          )}
        </p>
        {ev.publicationState !== 'published' && (
          <div role="note" className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-dashed border-gold/40 bg-gold/5 px-5 py-4">
            <EyeOff aria-hidden className="size-5 shrink-0 text-gold" />
            <p className="min-w-56 flex-1 text-sm"><strong>Draft: only admins can see this event.</strong> Add houses, sports and matches, then publish it so visitors can follow along.</p>
            {section !== 'settings' && !volunteer && (
              <Link href={`${path}/settings#publicationState`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>Go to publishing<ArrowRight aria-hidden /></Link>
            )}
          </div>
        )}
        <nav data-bottom-nav aria-label="Event sections" className="max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-30 max-lg:border-t max-lg:border-white/10 max-lg:bg-surface/95 max-lg:pb-[env(safe-area-inset-bottom)] max-lg:backdrop-blur lg:sticky lg:top-2 lg:z-20 lg:mb-8 lg:rounded-full lg:border lg:border-white/8 lg:bg-ground/95 lg:p-2 lg:backdrop-blur">
          <ul className={cn(volunteer ? 'grid grid-cols-2' : 'grid grid-cols-5', 'lg:flex lg:items-center lg:gap-1.5')}>
            {groups.map((g, gi) => (
              <li key={g.label} className={cn('contents lg:flex lg:shrink-0 lg:items-center lg:gap-1.5', gi > 0 && 'lg:ml-1 lg:border-l lg:border-white/10 lg:pl-2.5')}>
                <span aria-hidden className="hidden pr-1 pl-2 text-[0.62rem] font-extrabold tracking-[0.14em] text-muted uppercase xl:inline">{g.label}</span>
                <ul className="contents lg:flex lg:gap-1.5">
                  {g.tabs.map(({ id: s, icon: Icon }) => (
                    <li key={s}>
                      <Link
                        href={`${path}/${s}`}
                        aria-current={s === section ? 'page' : undefined}
                        className="group/tab flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold whitespace-nowrap text-muted transition-colors aria-[current=page]:text-white min-[400px]:text-xs lg:tap lg:h-11 lg:flex-row lg:gap-2 lg:rounded-full lg:px-4 lg:text-sm lg:font-bold lg:hover:bg-raised lg:hover:text-white lg:aria-[current=page]:bg-gold lg:aria-[current=page]:text-on-gold"
                      >
                        <span className="flex h-7 w-12 items-center justify-center rounded-full transition-colors duration-150 max-lg:group-aria-[current=page]/tab:bg-gold max-lg:group-aria-[current=page]/tab:text-on-gold lg:size-auto">
                          <Icon aria-hidden className="size-5 shrink-0 lg:size-4" />
                        </span>
                        {SECTIONS[s]}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </nav>
        {section === 'settings' && (
          <div className="grid gap-10">
            <EventForm branchId={branchId} base={base} publicPath={publicPath} event={{
              id: eventId, name: ev.name, slug: ev.slug, description: ev.description ?? '',
              startDate: ev.startDate, endDate: ev.endDate, publicationState: ev.publicationState, lifecycleStatus: ev.lifecycleStatus,
              bannerMediaId: ev.bannerMediaId ? String(ev.bannerMediaId) : null, everPublished: !!ev.firstPublishedAt,
            }} />
            {!volunteer && <section aria-labelledby="danger" className="grid max-w-3xl gap-3 rounded-lg border border-danger/30 bg-danger/5 p-6">
              <h2 id="danger" className="display text-2xl text-danger">Delete this event</h2>
              <p className="text-sm text-muted">Removes the event and everything in it for good, including the points history.</p>
              <div><DeleteEvent branchId={branchId} base={base} event={{ id: eventId, name: ev.name }} /></div>
            </section>}
          </div>
        )}
        {section === 'houses' && <HousesSection {...props} />}
        {section === 'sports' && <SportsSection {...props} />}
        {section === 'matches' && <MatchesSection {...props} search={search} path={path} />}
        {section === 'leaderboard' && <LeaderboardSection {...props} search={search} path={path} />}
      </Page>
    </>
  );
}

type EventRow = Awaited<ReturnType<typeof listEvents>>[number];

export function EventList({ events, base }: { events: EventRow[]; base: string }) {
  if (!events.length)
    return (
      <div className="rounded-lg border border-dashed border-white/15 bg-surface p-10 text-center">
        <p className="display mb-1 text-3xl">No events yet</p>
        <p className="mb-5 text-muted">Create one to start adding houses, sports and matches.</p>
        <Link href={`${base}/new`} className={buttonVariants()}><Plus aria-hidden />Create the first event</Link>
      </div>
    );
  return (
    <ul className="grid gap-3">
      {events.map((e) => (
        <li key={String(e._id)}>
          <Link href={`${base}/${e._id}`} className="rounded-lg bg-surface ring-1 ring-white/8 tap hover:ring-gold/50 group flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4">
            <span className="min-w-0 flex-1">
              <span className="display block text-2xl leading-tight text-balance">{e.name}</span>
              <span className="mt-1 block text-xs font-bold tracking-[0.14em] text-muted uppercase">{e.startDate === e.endDate ? formatDay(e.startDate) : `${formatDay(e.startDate)} – ${formatDay(e.endDate)}`}</span>
            </span>
            <span className="flex items-center gap-2"><Visibility state={e.publicationState} /><StatusBadge status={e.lifecycleStatus} /></span>
            <ArrowRight aria-hidden className="size-5 text-muted transition-transform duration-300 group-hover:translate-x-1 group-hover:text-gold" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
