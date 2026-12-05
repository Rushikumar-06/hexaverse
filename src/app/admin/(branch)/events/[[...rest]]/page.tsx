import { EventArea } from '@/components/admin/event/EventArea';
import { pageActor } from '@/services/guard';

export const metadata = { title: 'Events' };

export default async function BranchEvents({ params, searchParams }: PageProps<'/admin/events/[[...rest]]'>) {
  const actor = await pageActor('branch_admin');
  const [{ rest = [] }, search] = await Promise.all([params, searchParams]);
  return <EventArea actor={actor} branchId={actor.branchId!} base="/admin/events" rest={rest} search={search} crumbs={(name) => [{ label: name, href: '/admin/dashboard' }]} />;
}
