import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowRight, Boxes, CalendarRange, EyeOff, ExternalLink, Layers, Megaphone, Plus, Settings2, Shield, Swords, Trophy, Volleyball } from 'lucide-react';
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
import { AnnouncementsSection, CategoriesSection, HousesSection, RoundsSection, SportsSection } from './MasterSections';
import { LeaderboardSection, MatchesSection } from './CompetitionSections';

const SECTIONS = {
  settings: 'Settings', houses: 'Houses', sports: 'Sports', categories: 'Categories', rounds: 'Rounds',
  matches: 'Matches', leaderboard: 'Leaderboard', announcements: 'Announcements',
} as const;
type Section = keyof typeof SECTIONS;
/** Tabs in two groups: what changes during the fest first, one-time setup after. */
const GROUPS: { label: string; tabs: { id: Section; icon: typeof Swords }[] }[] = [
  { label: 'During the fest', tabs: [{ id: 'matches', icon: Swords }, { id: 'leaderboard', icon: Trophy }, { id: 'announcements', icon: Megaphone }] },
  { label: 'Setup', tabs: [{ id: 'houses', icon: Shield }, { id: 'sports', icon: Volleyball }, { id: 'categories', icon: Boxes }, { id: 'rounds', icon: Layers }, { id: 'settings', icon: Settings2 }] },
];
type Crumb = { label: string; href?: string };
type Search = Record<string, string | string[] | undefined>;

const or404 = <T,>(p: Promise<T>) => p.catch((e) => (e instanceof AppError && e.status === 404 ? notFound() : Promise.reject(e)));

/**
 * The whole event workspace, shared by both admin roles (§7). `base` is the events list URL for the role;
 * `rest` is what follows it: [] list, ['new'], [eventId], [eventId, section].
 */
export async function EventArea({ actor, branchId, base, rest, crumbs, search }: { actor: Actor; branchId: string; base: string; rest: string[]; crumbs: (branchName: string) => Crumb[]; search: Search }) {
  assertBranch(actor, branchId);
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
          <p className="mb-6 max-w-prose text-muted-foreground">Events start as drafts, hidden from the public. Add houses, sports and matches, then publish from Settings.</p>
          <EventForm branchId={branchId} base={base} publicPath={publicPath} />
        </Page>
      </>
    );
  }
  const [eventId, section = ''] = rest;
  if (rest.length > 2 || (rest.length === 2 && !(section in SECTIONS))) notFound();
  const ev = await or404(getEventForAdmin(actor, branchId, eventId));
  // Opening an event lands where the work is: the match list once it is public, setup while it is a draft.
  if (rest.length === 1) redirect(`${base}/${eventId}/${ev.publicationState === 'published' ? 'matches' : 'settings'}`);
  const path = `${base}/${eventId}`;
  const api = `/api/admin/branches/${branchId}/events/${eventId}`;
  const props = { actor, branchId, eventId, api, published: !!ev.firstPublishedAt };

  return (
    <>
      <ScopeBar items={[...trail, eventsCrumb, { label: ev.name, href: `${path}/settings` }, { label: SECTIONS[section as Section] }]} />
      <Page
        title={ev.name}
        action={ev.publicationState === 'published' ? (
          <Link href={`${publicPath}/${ev.slug}`} className={buttonVariants({ variant: 'outline' })} target="_blank">
            <ExternalLink aria-hidden />Public page<span className="sr-only"> (opens in a new tab)</span>
          </Link>
        ) : undefined}
      >
        <p className="-mt-5 mb-6 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Visibility state={ev.publicationState} />
          <StatusBadge status={ev.lifecycleStatus} />
          <span className="inline-flex items-center gap-1.5"><CalendarRange aria-hidden className="size-4" />{ev.startDate === ev.endDate ? formatDay(ev.startDate) : `${formatDay(ev.startDate)} – ${formatDay(ev.endDate)}`}</span>
        </p>
        {ev.publicationState !== 'published' && (
          <div role="note" className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-dashed border-navy-600/40 bg-white px-5 py-4">
            <EyeOff aria-hidden className="size-5 shrink-0 text-navy-600" />
            <p className="min-w-56 flex-1 text-sm"><strong>Draft: only admins can see this event.</strong> Add houses, sports and matches, then publish it so visitors can follow along.</p>
            {section !== 'settings' && (
              <Link href={`${path}/settings#publicationState`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>Go to publishing<ArrowRight aria-hidden /></Link>
            )}
          </div>
        )}
        <nav aria-label="Event sections" className="sticky top-0 z-20 -mx-4 mb-8 border-b border-border bg-background/90 px-4 backdrop-blur md:mx-0 md:rounded-2xl md:border md:bg-white md:px-2 md:shadow-sm">
          <ul className="flex items-stretch gap-1 overflow-x-auto [scrollbar-width:none]">
            {GROUPS.map((g, gi) => (
              <li key={g.label} className={cn('flex shrink-0 items-center gap-1', gi > 0 && 'ml-2 border-l border-border pl-3')}>
                <span aria-hidden className="kicker hidden pr-1 text-[0.625rem] text-muted-foreground 2xl:inline">{g.label}</span>
                <ul className="flex gap-1">
                  {g.tabs.map(({ id: s, icon: Icon }) => (
                    <li key={s}>
                      <Link
                        href={`${path}/${s}`}
                        aria-current={s === section ? 'page' : undefined}
                        className="tab-ink flex h-12 items-center gap-2 px-3 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground"
                      >
                        <Icon aria-hidden className={cn('size-4', s === section && 'text-azure-600')} />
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
              id: eventId, name: ev.name, slug: ev.slug, description: ev.description ?? '', rules: ev.rules ?? '', guidelines: ev.guidelines ?? '',
              startDate: ev.startDate, endDate: ev.endDate, publicationState: ev.publicationState, lifecycleStatus: ev.lifecycleStatus,
              bannerMediaId: ev.bannerMediaId ? String(ev.bannerMediaId) : null, everPublished: !!ev.firstPublishedAt,
            }} />
            <section aria-labelledby="danger" className="grid max-w-3xl gap-3 rounded-2xl border border-destructive/30 bg-magenta-100/40 p-6">
              <h2 id="danger" className="display text-2xl text-destructive">Delete this event</h2>
              <p className="text-sm text-muted-foreground">Removes the event and everything in it for good, including the points history.</p>
              <div><DeleteEvent branchId={branchId} base={base} event={{ id: eventId, name: ev.name }} /></div>
            </section>
          </div>
        )}
        {section === 'houses' && <HousesSection {...props} />}
        {section === 'sports' && <SportsSection {...props} />}
        {section === 'categories' && <CategoriesSection {...props} />}
        {section === 'rounds' && <RoundsSection {...props} />}
        {section === 'matches' && <MatchesSection {...props} search={search} path={path} />}
        {section === 'leaderboard' && <LeaderboardSection {...props} search={search} path={path} />}
        {section === 'announcements' && <AnnouncementsSection {...props} />}
      </Page>
    </>
  );
}

type EventRow = Awaited<ReturnType<typeof listEvents>>[number];

export function EventList({ events, base }: { events: EventRow[]; base: string }) {
  if (!events.length)
    return (
      <div className="rounded-2xl border border-dashed border-navy-200 bg-white/60 p-8 text-center">
        <p className="display mb-1 text-2xl">No events yet</p>
        <p className="mb-5 text-muted-foreground">Create one to start adding houses, sports and matches.</p>
        <Link href={`${base}/new`} className={buttonVariants()}><Plus aria-hidden />Create the first event</Link>
      </div>
    );
  return (
    <ul className="deal grid gap-3">
      {events.map((e) => (
        <li key={String(e._id)}>
          <Link href={`${base}/${e._id}`} className="surface lift group flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-lg font-bold">{e.name}</span>
              <span className="text-sm text-muted-foreground">{e.startDate === e.endDate ? formatDay(e.startDate) : `${formatDay(e.startDate)} – ${formatDay(e.endDate)}`}</span>
            </span>
            <span className="flex items-center gap-2"><Visibility state={e.publicationState} /><StatusBadge status={e.lifecycleStatus} /></span>
            <ArrowRight aria-hidden className="size-5 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1 group-hover:text-azure-600" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
