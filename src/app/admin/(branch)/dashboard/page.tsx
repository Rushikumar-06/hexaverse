import Link from 'next/link';
import { ArrowRight, ExternalLink, Megaphone, Plus, Swords, Trophy, Wrench } from 'lucide-react';
import { Page, Section, Stat } from '@/components/admin/Shell';
import { ScopeBar } from '@/components/admin/ScopeBar';
import { EventList } from '@/components/admin/event/EventArea';
import { StatusBadge, Visibility } from '@/components/admin/event/bits';
import { buttonVariants } from '@/components/ui/button';
import { formatDay } from '@/lib/time';
import { Branch } from '@/models';
import { listEvents } from '@/services/events';
import { listMatchesAdmin } from '@/services/matches';
import { pageActor } from '@/services/guard';

export const metadata = { title: 'Dashboard' };

const days = (a: string, b: string) => (a === b ? formatDay(a) : `${formatDay(a)} – ${formatDay(b)}`);

export default async function BranchDashboard() {
  const actor = await pageActor('branch_admin');
  const branchId = actor.branchId!;
  const [branch, events] = await Promise.all([Branch.findById(branchId).select('name slug').lean(), listEvents(actor, branchId)]);
  const published = events.filter((e) => e.publicationState === 'published');
  const drafts = events.filter((e) => e.publicationState !== 'published');
  // Events the public can see right now and that are running: the admin's fest-day work happens here.
  const running = published.filter((e) => e.lifecycleStatus === 'ongoing');
  const liveCounts = await Promise.all(running.map((e) => listMatchesAdmin(actor, branchId, String(e._id), { status: 'ongoing' }).then((m) => m.length)));
  const liveMatches = liveCounts.reduce((n, c) => n + c, 0);
  const name = branch?.name ?? 'Your branch';

  return (
    <>
      <ScopeBar items={[{ label: name }]} />
      <Page
        kicker="Branch control room"
        title={name}
        intro={<>Your branch’s public page is <Link href={`/branches/${branch?.slug}`} target="_blank" className="font-semibold text-primary underline underline-offset-4">/branches/{branch?.slug}</Link>.</>}
        action={<Link href="/admin/events/new" className={buttonVariants()}><Plus aria-hidden />New event</Link>}
      >
        <div className="deal mb-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat label="Live matches" value={liveMatches} tone="live" />
          <Stat label="Running events" value={running.length} />
          <Stat label="Published" value={published.length} />
          <Stat label="Drafts" value={drafts.length} />
        </div>

        {running.length > 0 && (
          <Section id="running" title="Running now" note="Shortcuts for what changes during the fest: results, points and news." className="mb-12">
            <ul className="grid gap-4 lg:grid-cols-2">
              {running.map((e, i) => {
                const base = `/admin/events/${e._id}`;
                return (
                  <li key={String(e._id)} className="surface live-ring overflow-hidden">
                    <div className="field px-6 py-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="display truncate text-3xl">{e.name}</p>
                          <p className="mt-1 text-sm text-muted-on-navy">{days(e.startDate, e.endDate)}</p>
                        </div>
                        <span className="inline-flex h-7 shrink-0 items-center gap-2 rounded-full bg-live-400 px-3 text-[0.6875rem] font-bold tracking-[0.12em] text-navy-950 uppercase">
                          <span aria-hidden className="live-dot" />{liveCounts[i]} live
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-3 divide-x divide-border">
                      {[
                        { href: `${base}/matches${liveCounts[i] ? '?status=ongoing' : ''}`, icon: Swords, label: 'Update matches' },
                        { href: `${base}/leaderboard`, icon: Trophy, label: 'Award points' },
                        { href: `${base}/announcements`, icon: Megaphone, label: 'Post news' },
                      ].map((a) => (
                        <Link key={a.label} href={a.href} className="group flex flex-col items-center gap-2 px-2 py-4 text-center text-sm font-semibold transition-colors hover:bg-navy-50 hover:text-azure-600">
                          <a.icon aria-hidden className="size-5 text-azure-600 transition-transform duration-300 group-hover:-translate-y-0.5" />
                          {a.label}
                        </Link>
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-3 border-t border-border px-6 py-3 text-sm">
                      <Link href={`${base}/settings`} className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-muted-foreground hover:text-foreground"><Wrench aria-hidden className="size-4" />Event setup</Link>
                      <Link href={`/branches/${branch?.slug}/${e.slug}`} target="_blank" className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-primary">
                        Public page<ExternalLink aria-hidden className="size-4" /><span className="sr-only"> (opens in a new tab)</span>
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Section>
        )}

        {drafts.length > 0 && (
          <Section id="drafts" title="Not published yet" note="Drafts are hidden from the public. Add houses, sports and matches, then publish from the event’s settings." className="mb-12">
            <ul className="grid gap-3 md:grid-cols-2">
              {drafts.map((e) => (
                <li key={String(e._id)}>
                  <Link href={`/admin/events/${e._id}/settings`} className="surface lift group flex items-center gap-4 p-5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-lg font-bold">{e.name}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><Visibility state={e.publicationState} /><StatusBadge status={e.lifecycleStatus} />{days(e.startDate, e.endDate)}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">Finish setup<ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover:translate-x-1" /></span>
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section id="all-events" title="All events">
          <EventList events={events} base="/admin/events" />
        </Section>
      </Page>
    </>
  );
}
