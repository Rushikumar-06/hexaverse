import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Page } from '@/components/admin/Shell';
import { ScopeBar } from '@/components/admin/ScopeBar';
import { EventList } from '@/components/admin/event/EventArea';
import { buttonVariants } from '@/components/ui/button';
import { Branch } from '@/models';
import { listEvents } from '@/services/events';
import { pageActor } from '@/services/guard';

export const metadata = { title: 'Dashboard' };

export default async function BranchDashboard() {
  const actor = await pageActor('branch_admin');
  const [branch, events] = await Promise.all([Branch.findById(actor.branchId).select('name slug').lean(), listEvents(actor, actor.branchId!)]);
  const live = events.filter((e) => e.publicationState === 'published').length;
  return (
    <>
      <ScopeBar items={[{ label: branch?.name ?? 'Your branch' }]} />
      <Page title={branch?.name ?? 'Your branch'} action={<Link href="/admin/events/new" className={buttonVariants()}><Plus aria-hidden />New event</Link>}>
        <p className="mb-8 max-w-prose text-muted-foreground">
          You manage the <strong className="text-foreground">{branch?.name}</strong> branch: {events.length} {events.length === 1 ? 'event' : 'events'}, {live} published.
          Its public page is{' '}
          <Link href={`/branches/${branch?.slug}`} className="font-semibold text-primary underline underline-offset-4">/branches/{branch?.slug}</Link>.
        </p>
        <h2 className="mb-3 text-lg font-bold">Events</h2>
        <EventList events={events} base="/admin/events" />
      </Page>
    </>
  );
}
