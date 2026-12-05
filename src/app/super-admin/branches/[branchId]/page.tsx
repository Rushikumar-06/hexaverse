import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarDays, UserPlus } from 'lucide-react';
import { Page } from '@/components/admin/Shell';
import { ScopeBar } from '@/components/admin/ScopeBar';
import { BranchForm, DeleteBranch } from '@/components/admin/super/BranchForm';
import { buttonVariants } from '@/components/ui/button';
import { AppError } from '@/lib/errors';
import { getBranch } from '@/services/branches';
import { pageActor } from '@/services/guard';
import { listAdmins } from '@/services/users';

export default async function BranchPage({ params }: PageProps<'/super-admin/branches/[branchId]'>) {
  const { branchId } = await params;
  const actor = await pageActor('super_admin');
  const branch = await getBranch(actor, branchId).catch((e) => (e instanceof AppError && e.status === 404 ? notFound() : Promise.reject(e)));
  const admins = (await listAdmins(actor)).filter((a) => String(a.branchId) === branchId);

  return (
    <>
      <ScopeBar items={[{ label: 'All branches', href: '/super-admin/branches' }, { label: branch.name }]} />
      <Page title={branch.name} action={<Link href={`/super-admin/branches/${branchId}/events`} className={buttonVariants()}><CalendarDays aria-hidden />Events</Link>}>
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <section aria-labelledby="details">
            <h2 id="details" className="mb-3 text-lg font-bold">Details</h2>
            <BranchForm branch={{ _id: branchId, name: branch.name, slug: branch.slug, description: branch.description }} />
          </section>
          <section aria-labelledby="admins">
            <h2 id="admins" className="mb-3 text-lg font-bold">Admins</h2>
            {admins.length ? (
              <ul className="divide-y divide-border rounded-xl border border-border bg-card">
                {admins.map((a) => (
                  <li key={String(a._id)} className="px-4 py-3">
                    <p className="font-semibold">{a.name}{!a.active && <span className="ml-2 text-sm font-normal text-muted-foreground">(deactivated)</span>}</p>
                    <p className="truncate text-sm text-muted-foreground">{a.email}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">No admins yet, so nobody can run this branch’s events.</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={`/super-admin/admins?branch=${branchId}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}><UserPlus aria-hidden />Add admin</Link>
              <Link href="/super-admin/admins" className={buttonVariants({ variant: 'link', size: 'sm' })}>Manage all admins</Link>
            </div>
          </section>
        </div>
        <section aria-labelledby="danger" className="mt-12 grid max-w-xl gap-3 rounded-xl border border-destructive/40 bg-card p-6">
          <h2 id="danger" className="text-lg font-bold">Delete this branch</h2>
          <p className="text-sm text-muted-foreground">Removes the branch, every event in it and its admin accounts for good.</p>
          <div><DeleteBranch branch={{ id: branchId, name: branch.name }} /></div>
        </section>
      </Page>
    </>
  );
}
