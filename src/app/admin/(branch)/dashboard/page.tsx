import Link from 'next/link';
import { Page } from '@/components/admin/Shell';
import { ScopeBar } from '@/components/admin/ScopeBar';
import { Branch } from '@/models';
import { pageActor } from '@/services/guard';

export const metadata = { title: 'Dashboard' };

// Event management for the branch arrives with Phase 3 (Task 15).
export default async function BranchDashboard() {
  const actor = await pageActor('branch_admin');
  const branch = await Branch.findById(actor.branchId).select('name slug').lean();
  return (
    <>
      <ScopeBar items={[{ label: branch?.name ?? 'Your branch' }]} />
      <Page title={branch?.name ?? 'Your branch'}>
        <p className="max-w-prose text-muted-foreground">
          You manage the <strong className="text-foreground">{branch?.name}</strong> branch. Its public page is{' '}
          <Link href={`/branches/${branch?.slug}`} className="font-semibold text-primary underline underline-offset-4">/branches/{branch?.slug}</Link>.
        </p>
      </Page>
    </>
  );
}
