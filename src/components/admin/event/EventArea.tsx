import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ExternalLink, Plus } from 'lucide-react';
import { Page } from '../Shell';
import { ScopeBar } from '../ScopeBar';
import { buttonVariants } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
  if (rest.length === 1) redirect(`${base}/${eventId}/settings`);
  if (rest.length > 2 || !(section in SECTIONS)) notFound();
  const ev = await or404(getEventForAdmin(actor, branchId, eventId));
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
        <p className="-mt-3 mb-5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Visibility state={ev.publicationState} />
          <StatusBadge status={ev.lifecycleStatus} />
          <span>{ev.startDate === ev.endDate ? formatDay(ev.startDate) : `${formatDay(ev.startDate)} – ${formatDay(ev.endDate)}`}</span>
        </p>
        <nav aria-label="Event sections" className="mb-8 border-b border-border">
          <ul className="-mb-px flex flex-wrap gap-x-1">
            {(Object.keys(SECTIONS) as Section[]).map((s) => (
              <li key={s}>
                <Link
                  href={`${path}/${s}`}
                  aria-current={s === section ? 'page' : undefined}
                  className="flex h-10 items-center border-b-2 border-transparent px-3 text-sm whitespace-nowrap text-muted-foreground hover:text-foreground aria-[current=page]:border-primary aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
                >
                  {SECTIONS[s]}
                </Link>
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
            <section aria-labelledby="danger" className="grid max-w-2xl gap-3 rounded-xl border border-destructive/40 bg-card p-6">
              <h2 id="danger" className="text-lg font-bold">Delete this event</h2>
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
      <div className="rounded-xl border border-dashed border-input bg-card p-6">
        <p className="mb-4 text-muted-foreground">No events yet. Create one to start adding houses, sports and matches.</p>
        <Link href={`${base}/new`} className={buttonVariants()}><Plus aria-hidden />Create the first event</Link>
      </div>
    );
  return (
    <div className="min-w-0 rounded-xl border border-border bg-card">
      <Table>
        <TableHeader className="bg-navy-100/60">
          <TableRow><TableHead>Event</TableHead><TableHead>Dates</TableHead><TableHead>Visibility</TableHead><TableHead>Status</TableHead></TableRow>
        </TableHeader>
        <TableBody>
          {events.map((e) => (
            <TableRow key={String(e._id)}>
              <TableCell className="whitespace-normal">
                <Link href={`${base}/${e._id}/settings`} className="font-semibold text-primary underline-offset-4 hover:underline">{e.name}</Link>
              </TableCell>
              <TableCell>{e.startDate === e.endDate ? formatDay(e.startDate) : `${formatDay(e.startDate)} – ${formatDay(e.endDate)}`}</TableCell>
              <TableCell><Visibility state={e.publicationState} /></TableCell>
              <TableCell><StatusBadge status={e.lifecycleStatus} /></TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
