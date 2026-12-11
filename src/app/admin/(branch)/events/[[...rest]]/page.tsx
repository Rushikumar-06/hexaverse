import { EventArea } from '@/components/admin/event/EventArea';
import { redirect } from 'next/navigation';
import { homeFor, pageActor } from '@/services/guard';

export const metadata = { title: 'Events' };

export default async function BranchEvents({ params, searchParams }: PageProps<'/admin/events/[[...rest]]'>) {
  const actor = await pageActor(['branch_admin', 'volunteer']);
  const [{ rest = [] }, search] = await Promise.all([params, searchParams]);
  if (actor.role === 'volunteer' && rest[0] !== actor.eventId) redirect(homeFor(actor));
  return <EventArea actor={actor} branchId={actor.branchId!} base="/admin/events" rest={rest} search={search} crumbs={(name) => [{ label: name, href: '/admin/dashboard' }]} />;
}
