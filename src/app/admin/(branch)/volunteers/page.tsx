import { VolunteersPanel } from '@/components/admin/super/VolunteersPanel';
import { pageActor } from '@/services/guard';

export const metadata = { title: 'Volunteers' };

export default async function BranchVolunteersPage() {
  const actor = await pageActor('branch_admin');
  return <VolunteersPanel actor={actor} crumbs={[{ label: 'Dashboard', href: '/admin/dashboard' }]} />;
}
