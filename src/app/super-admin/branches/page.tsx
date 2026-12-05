import Link from 'next/link';
import { Plus } from 'lucide-react';
import { Page } from '@/components/admin/Shell';
import { ScopeBar } from '@/components/admin/ScopeBar';
import { BranchTable } from '@/components/admin/super/BranchTable';
import { buttonVariants } from '@/components/ui/button';
import { branchSummaries } from '@/services/branches';
import { pageActor } from '@/services/guard';

export const metadata = { title: 'Branches' };

export default async function BranchesPage() {
  const rows = await branchSummaries(await pageActor('super_admin'));
  return (
    <>
      <ScopeBar items={[{ label: 'All branches' }]} />
      <Page title="Branches" action={<Link href="/super-admin/branches/new" className={buttonVariants()}><Plus aria-hidden />New branch</Link>}>
        {rows.length ? (
          <BranchTable rows={rows} />
        ) : (
          <p className="rounded-xl border border-dashed border-input bg-card p-8 text-muted-foreground">
            No branches yet. <Link href="/super-admin/branches/new" className="font-semibold text-primary underline underline-offset-4">Create the first one</Link>.
          </p>
        )}
      </Page>
    </>
  );
}
