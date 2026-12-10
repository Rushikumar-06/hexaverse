import Link from 'next/link';
import { Plus, TriangleAlert, UserPlus } from 'lucide-react';
import { Page, Section, Stat } from '@/components/admin/Shell';
import { ScopeBar } from '@/components/admin/ScopeBar';
import { BranchTable } from '@/components/admin/super/BranchTable';
import { buttonVariants } from '@/components/ui/button';
import { branchSummaries } from '@/services/branches';
import { countPendingDeletions } from '@/services/deletion';
import { pageActor } from '@/services/guard';

export const metadata = { title: 'Dashboard' };
const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;

export default async function Dashboard() {
  const actor = await pageActor('super_admin');
  const [rows, pendingDeletions] = await Promise.all([branchSummaries(actor), countPendingDeletions(actor)]);
  const active = rows.reduce((n, b) => n + b.activeAdmins, 0);
  const events = rows.reduce((n, b) => n + b.events, 0);
  const unstaffed = rows.filter((b) => b.activeAdmins === 0);

  return (
    <>
      <ScopeBar items={[{ label: 'All branches' }]} />
      <Page
        band
        kicker="Super admin"
        title="Overview"
        intro="Every NIAT branch at a glance: who runs it and how many events it has."
        action={rows.length > 0 && <>
          <Link href="/super-admin/admins#add" className={buttonVariants({ variant: 'outline' })}><UserPlus aria-hidden />Add admin</Link>
          <Link href="/super-admin/branches/new" className={buttonVariants()}><Plus aria-hidden />New branch</Link>
        </>}
      >
        {rows.length > 0 && (
          <div className="mb-10 grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-4">
            <Stat label="Branches" value={rows.length} href="/super-admin/branches" />
            <Stat label="Active admins" value={active} href="/super-admin/admins" />
            <Stat label="Events" value={events} />
            <Stat label="Need an admin" value={unstaffed.length} tone="warn" />
          </div>
        )}

        {pendingDeletions > 0 && (
          <p role="status" className="mb-10 flex items-start gap-3 rounded-lg border border-danger/30 bg-danger/5 p-5 text-sm">
            <TriangleAlert aria-hidden className="mt-0.5 size-5 shrink-0 text-danger" />
            <span>{plural(pendingDeletions, 'deleted branch or event', 'deleted branches or events')} still {pendingDeletions === 1 ? 'has' : 'have'} images waiting to be removed. They are already hidden from the site. Ask the operator to run <code>scripts/resume-deletions.mts</code>.</span>
          </p>
        )}

        {rows.length === 0 ? (
          <section className="rounded-lg bg-surface p-8 ring-1 ring-gold/40 md:p-12">
            <p className="kicker text-gold">Start here</p>
            <h2 className="display mt-2 text-5xl">Start with a branch</h2>
            <p className="mt-2 max-w-prose text-muted">Each branch runs its own events, houses and leaderboard. Create one, then add the admins who will run it.</p>
            <Link href="/super-admin/branches/new" className="tap mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-gold px-6 font-extrabold text-on-gold hover:bg-[#ffd25e]"><Plus aria-hidden />Create the first branch</Link>
          </section>
        ) : (
          <>
            {unstaffed.length > 0 && (
              <section aria-labelledby="attention" className="mb-10 flex flex-wrap items-start gap-4 rounded-lg border border-danger/30 bg-danger/5 p-5">
                <TriangleAlert aria-hidden className="mt-0.5 size-6 shrink-0 text-danger" />
                <div className="min-w-0 flex-1">
                <h2 id="attention" className="font-sans text-xl font-extrabold">{plural(unstaffed.length, 'branch', 'branches')} without an active admin</h2>
                <p className="mt-1 text-sm text-white/85">Nobody can run events there until an admin is assigned.</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {unstaffed.map((b) => (
                    <li key={String(b._id)}>
                      <Link href={`/super-admin/admins?branch=${b._id}`} className={buttonVariants({ variant: 'outline', size: 'sm', className: 'bg-surface' })}>
                        <UserPlus aria-hidden />Add admin to {b.name}
                      </Link>
                    </li>
                  ))}
                </ul>
                </div>
              </section>
            )}
            <Section id="branches" title="Branches">
              <BranchTable rows={rows} />
            </Section>
          </>
        )}
      </Page>
    </>
  );
}
