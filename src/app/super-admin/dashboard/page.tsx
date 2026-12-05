import Link from 'next/link';
import { Plus, UserPlus } from 'lucide-react';
import { Page } from '@/components/admin/Shell';
import { ScopeBar } from '@/components/admin/ScopeBar';
import { BranchTable } from '@/components/admin/super/BranchTable';
import { buttonVariants } from '@/components/ui/button';
import { branchSummaries } from '@/services/branches';
import { pageActor } from '@/services/guard';

export const metadata = { title: 'Dashboard' };
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

export default async function Dashboard() {
  const rows = await branchSummaries(await pageActor('super_admin'));
  const active = rows.reduce((n, b) => n + b.activeAdmins, 0);
  const events = rows.reduce((n, b) => n + b.events, 0);
  const unstaffed = rows.filter((b) => b.activeAdmins === 0);

  return (
    <>
      <ScopeBar items={[{ label: 'All branches' }]} />
      <Page
        title="Overview"
        action={rows.length > 0 && <Link href="/super-admin/branches/new" className={buttonVariants()}><Plus aria-hidden />New branch</Link>}
      >
        <p className="mb-8 text-lg text-muted-foreground">
          <strong className="text-foreground">{plural(rows.length, 'branch', 'branches')}</strong>, {plural(active, 'active admin')} and {plural(events, 'event')}.
        </p>

        {rows.length === 0 ? (
          <section className="rounded-xl border border-dashed border-input bg-card p-8">
            <h2 className="text-lg font-bold">Start with a branch</h2>
            <p className="mt-1 max-w-prose text-muted-foreground">Each branch runs its own events, houses and leaderboard. Create one, then add the admins who will run it.</p>
            <Link href="/super-admin/branches/new" className={buttonVariants({ className: 'mt-4' })}><Plus aria-hidden />Create the first branch</Link>
          </section>
        ) : (
          <>
            {unstaffed.length > 0 && (
              <section aria-labelledby="attention" className="mb-8 rounded-xl border border-violet-600/30 bg-violet-100 p-5">
                <h2 id="attention" className="font-bold">{plural(unstaffed.length, 'branch', 'branches')} without an active admin</h2>
                <p className="mt-1 text-sm text-foreground/80">Nobody can run events there until an admin is assigned.</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {unstaffed.map((b) => (
                    <li key={String(b._id)}>
                      <Link href={`/super-admin/admins?branch=${b._id}`} className={buttonVariants({ variant: 'outline', size: 'sm', className: 'bg-card' })}>
                        <UserPlus aria-hidden />Add admin to {b.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <h2 className="mb-3 text-lg font-bold">Branches</h2>
            <BranchTable rows={rows} />
          </>
        )}
      </Page>
    </>
  );
}
