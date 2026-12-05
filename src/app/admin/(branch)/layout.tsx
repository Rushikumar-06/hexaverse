import { Shell } from '@/components/admin/Shell';
import { Branch } from '@/models';
import { pageActor } from '@/services/guard';

export default async function BranchAdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await pageActor('branch_admin');
  const branch = await Branch.findById(actor.branchId).select('name').lean();
  return (
    <Shell who={actor.name} roleLine={`Branch Admin · ${branch?.name ?? ''}`} nav={[{ href: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' }, { href: '/admin/events', label: 'Events', icon: 'events' }]}>
      {children}
    </Shell>
  );
}
