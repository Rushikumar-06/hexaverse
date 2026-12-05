import { Shell } from '@/components/admin/Shell';
import { pageActor } from '@/services/guard';

export default async function SuperAdminLayout({ children }: LayoutProps<'/super-admin'>) {
  const actor = await pageActor('super_admin');
  return (
    <Shell
      who={actor.name}
      roleLine="Super Admin · all branches"
      nav={[
        { href: '/super-admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
        { href: '/super-admin/branches', label: 'Branches', icon: 'branches' },
        { href: '/super-admin/admins', label: 'Admins', icon: 'admins' },
      ]}
    >
      {children}
    </Shell>
  );
}
