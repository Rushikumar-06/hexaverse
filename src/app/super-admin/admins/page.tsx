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
        <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <section aria-labelledby="add" className="xl:sticky xl:top-6 xl:order-last">
          <h2 id="add" className="display mb-4 text-2xl">Add an admin</h2>
          <AdminCreateForm branches={branches} defaultBranch={wanted} />
        </section>

        <section aria-labelledby="all" className="min-w-0">
          <h2 id="all" className="display mb-4 text-2xl">All admins <span className="font-sans text-base font-semibold text-muted-foreground">({admins.length})</span></h2>
          {admins.length === 0 ? (
            <p className="border-[3px] border-dashed border-hairline bg-card p-8 text-center text-muted-foreground">No branch admins yet. Add the first one with the form.</p>
          ) : (
            <div className="surface overflow-hidden">
              <ul className="divide-y divide-border">
                {admins.map((a) => {
                  const bId = String(a.branchId);
                  const bName = branchName.get(bId) ?? 'Deleted branch';
                  return (
                    <li key={String(a._id)} data-testid="admin-row" className={`flex flex-wrap items-center gap-x-6 gap-y-3 border-l-4 px-5 py-4 transition-colors hover:bg-paper-deep ${a.active ? 'border-transparent' : 'border-destructive/50 bg-paper-deep/60'}`}>
                      <div className="flex min-w-60 flex-1 items-center gap-3">
                        <span aria-hidden className={`flex size-11 shrink-0 items-center justify-center border-2 border-ink text-lg font-bold ${a.active ? 'bg-accent text-ink' : 'bg-paper-deep text-muted-foreground'}`}>{a.name.charAt(0).toUpperCase()}</span>
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-2 font-semibold">
                            {a.name}
                            {a.active
                              ? <Badge className="rounded-none border-2 border-ink bg-accent font-mono text-[0.7rem] font-bold tracking-[0.2em] text-ink uppercase">Active</Badge>
                              : <Badge variant="outline" className="border-dashed text-muted-foreground">Deactivated</Badge>}
                          </p>
                          <p className="truncate text-sm text-muted-foreground">{a.email} · <span className="text-foreground">{bName}</span></p>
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
