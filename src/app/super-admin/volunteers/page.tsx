import { VolunteersPanel } from '@/components/admin/super/VolunteersPanel';
import { pageActor } from '@/services/guard';

export const metadata = { title: 'Volunteers' };

export default async function SuperVolunteersPage() {
  const actor = await pageActor('super_admin');
  return <VolunteersPanel actor={actor} crumbs={[{ label: 'All branches', href: '/super-admin/branches' }]} />;
}
