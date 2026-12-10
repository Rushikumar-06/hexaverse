import { Page } from '@/components/admin/Shell';
import { ScopeBar } from '@/components/admin/ScopeBar';
import { AdminCreateForm } from '@/components/admin/super/AdminCreateForm';
import { AdminRowActions } from '@/components/admin/super/AdminRowActions';
import { Badge } from '@/components/ui/badge';
import { listBranches } from '@/services/branches';
import { pageActor } from '@/services/guard';
import { listAdmins } from '@/services/users';

export const metadata = { title: 'Admins' };

export default async function AdminsPage({ searchParams }: PageProps<'/super-admin/admins'>) {
  const actor = await pageActor('super_admin');
  const [admins, branchDocs, sp] = await Promise.all([listAdmins(actor), listBranches(actor), searchParams]);
  const branches = branchDocs.map((b) => ({ id: String(b._id), name: b.name }));
  const branchName = new Map(branches.map((b) => [b.id, b.name]));
  const wanted = typeof sp.branch === 'string' && branchName.has(sp.branch) ? sp.branch : undefined;

  return (
    <>
      <ScopeBar items={[{ label: 'All branches', href: '/super-admin/branches' }, { label: 'Admins' }]} />
      <Page kicker="Super admin" title="Branch admins" intro="Each admin runs exactly one branch. Deactivate someone to sign them out at once.">
        <div className="grid min-w-0 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-10">
        <section aria-labelledby="add" className={`min-w-0 scroll-mt-20 xl:sticky xl:top-6 xl:order-last ${wanted ? '' : 'order-last'}`}>
          <h2 id="add" className="display mb-4 text-2xl">Add an admin</h2>
          <AdminCreateForm branches={branches} defaultBranch={wanted} />
        </section>

        <section aria-labelledby="all" className="min-w-0">
          <h2 id="all" className="display mb-4 text-2xl">All admins <span className="font-sans text-base font-semibold text-muted">({admins.length})</span></h2>
          {admins.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/15 bg-surface p-5 text-muted sm:p-8 sm:text-center">No branch admins yet.</p>
          ) : (
            <div className="rounded-lg bg-surface ring-1 ring-white/8 overflow-hidden">
              <ul className="divide-y divide-white/8">
                {admins.map((a) => {
                  const bId = String(a.branchId);
                  const bName = branchName.get(bId) ?? 'Deleted branch';
                  return (
                    <li key={String(a._id)} data-testid="admin-row" className={`flex flex-col gap-3 border-l-4 px-4 py-4 transition-colors hover:bg-raised/50 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 sm:px-5 ${a.active ? 'border-transparent' : 'border-danger/50 bg-raised/40'}`}>
                      <div className="flex min-w-0 flex-1 items-center gap-3 sm:basis-60">
                        <span aria-hidden className={`flex size-11 shrink-0 items-center justify-center rounded-full font-display text-xl ${a.active ? 'bg-gold text-on-gold' : 'bg-raised text-muted'}`}>{a.name.charAt(0).toUpperCase()}</span>
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-2 font-semibold wrap-anywhere">
                            {a.name}
                            {a.active
                              ? <Badge className="bg-gold text-[0.7rem] font-extrabold tracking-[0.12em] text-on-gold uppercase">Active</Badge>
                              : <Badge variant="outline" className="border-dashed text-muted">Deactivated</Badge>}
                          </p>
                          <p className="text-sm text-muted wrap-anywhere">{a.email} · <span className="text-foreground">{bName}</span></p>
                        </div>
                      </div>
                      <AdminRowActions admin={{ id: String(a._id), name: a.name, active: a.active, branchId: bId, branchName: bName }} branches={branches} />
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
        </div>
      </Page>
    </>
  );
}
