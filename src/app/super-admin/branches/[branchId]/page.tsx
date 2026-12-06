import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CalendarDays, ExternalLink, UserPlus } from 'lucide-react';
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
      <Page kicker="Branch" title={branch.name} action={<>
        <a href={`/branches/${branch.slug}`} target="_blank" className={buttonVariants({ variant: 'outline' })}><ExternalLink aria-hidden />Public page<span className="sr-only"> (opens in a new tab)</span></a>
        <Link href={`/super-admin/branches/${branchId}/events`} className={buttonVariants()}><CalendarDays aria-hidden />Events</Link>
      </>}>
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <section aria-labelledby="details">
            <h2 id="details" className="display mb-4 text-2xl">Details</h2>
            <BranchForm branch={{ _id: branchId, name: branch.name, slug: branch.slug, description: branch.description }} />
          </section>
          <section aria-labelledby="admins">
            <h2 id="admins" className="display mb-4 text-2xl">Admins</h2>
            {admins.length ? (
              <ul className="surface divide-y divide-border overflow-hidden">
                {admins.map((a) => (
                  <li key={String(a._id)} className="flex items-center gap-3 px-4 py-3">
                    <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-azure-100 font-bold text-azure-700">{a.name.charAt(0).toUpperCase()}</span>
                    <div className="min-w-0">
                    <p className="font-semibold">{a.name}{!a.active && <span className="ml-2 text-sm font-normal text-muted-foreground">(deactivated)</span>}</p>
                    <p className="truncate text-sm text-muted-foreground">{a.email}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-2xl border border-destructive/30 bg-magenta-100/50 p-4 text-sm font-semibold text-destructive">No admins yet, so nobody can run this branch’s events.</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={`/super-admin/admins?branch=${branchId}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}><UserPlus aria-hidden />Add admin</Link>
              <Link href="/super-admin/admins" className={buttonVariants({ variant: 'link', size: 'sm' })}>Manage all admins</Link>
            </div>
          </section>
        </div>
        <section aria-labelledby="danger" className="mt-14 grid max-w-3xl gap-3 rounded-2xl border border-destructive/30 bg-magenta-100/40 p-6">
          <h2 id="danger" className="display text-2xl text-destructive">Delete this branch</h2>
          <p className="text-sm text-muted-foreground">Removes the branch, every event in it and its admin accounts for good.</p>
          <div><DeleteBranch branch={{ id: branchId, name: branch.name }} /></div>
        </section>
      </Page>
    </>
  );
}
