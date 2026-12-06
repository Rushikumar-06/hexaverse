import { Page } from '@/components/admin/Shell';
import { ScopeBar } from '@/components/admin/ScopeBar';
import { BranchForm } from '@/components/admin/super/BranchForm';
import { pageActor } from '@/services/guard';

export const metadata = { title: 'New branch' };

export default async function NewBranchPage() {
  await pageActor('super_admin');
  return (
    <>
      <ScopeBar items={[{ label: 'All branches', href: '/super-admin/branches' }, { label: 'New branch' }]} />
      <Page title="New branch">
        <BranchForm />
      </Page>
    </>
  );
}
