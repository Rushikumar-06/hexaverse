import { EventArea } from '@/components/admin/event/EventArea';
import { pageActor } from '@/services/guard';

export const metadata = { title: 'Events' };

export default async function SuperAdminBranchEvents({ params, searchParams }: PageProps<'/super-admin/branches/[branchId]/events/[[...rest]]'>) {
  const actor = await pageActor('super_admin');
  const [{ branchId, rest = [] }, search] = await Promise.all([params, searchParams]);
  return (
    <EventArea actor={actor} branchId={branchId} base={`/super-admin/branches/${branchId}/events`} rest={rest} search={search}
      crumbs={(name) => [{ label: 'All branches', href: '/super-admin/branches' }, { label: name, href: `/super-admin/branches/${branchId}` }]} />
  );
}
