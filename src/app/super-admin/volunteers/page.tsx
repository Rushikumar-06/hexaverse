import { VolunteersPanel } from '@/components/admin/super/VolunteersPanel';
import { pageActor } from '@/services/guard';

export const metadata = { title: 'Volunteers' };

export default async function SuperVolunteersPage({ searchParams }: PageProps<'/super-admin/volunteers'>) {
  const [actor, { page }] = await Promise.all([pageActor('super_admin'), searchParams]);
  return <VolunteersPanel actor={actor} path="/super-admin/volunteers" page={Number(page) || 1} crumbs={[{ label: 'All branches', href: '/super-admin/branches' }]} />;
}
