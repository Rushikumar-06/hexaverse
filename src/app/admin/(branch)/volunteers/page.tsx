import { VolunteersPanel } from '@/components/admin/super/VolunteersPanel';
import { pageActor } from '@/services/guard';

export const metadata = { title: 'Volunteers' };

export default async function BranchVolunteersPage({ searchParams }: PageProps<'/admin/volunteers'>) {
  const [actor, { page }] = await Promise.all([pageActor('branch_admin'), searchParams]);
  return <VolunteersPanel actor={actor} path="/admin/volunteers" page={Number(page) || 1} crumbs={[{ label: 'Dashboard', href: '/admin/dashboard' }]} />;
}
