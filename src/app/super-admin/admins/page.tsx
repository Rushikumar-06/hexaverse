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
      <Page title="Branch admins">
        <section aria-labelledby="add" className="mb-10">
          <h2 id="add" className="mb-3 text-lg font-bold">Add an admin</h2>
          <AdminCreateForm branches={branches} defaultBranch={wanted} />
        </section>

        <section aria-labelledby="all">
          <h2 id="all" className="mb-3 text-lg font-bold">All admins <span className="font-normal text-muted-foreground">({admins.length})</span></h2>
          {admins.length === 0 ? (
            <p className="rounded-xl border border-dashed border-input bg-card p-6 text-muted-foreground">No branch admins yet. Add one above.</p>
          ) : (
            <div className="rounded-xl border border-border bg-card">
              <div aria-hidden className="hidden grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_7rem_19rem] gap-4 rounded-t-xl border-b border-border bg-navy-100/60 px-4 py-2.5 text-sm font-medium md:grid">
                <span>Admin</span><span>Branch</span><span>Status</span><span />
              </div>
              <ul className="divide-y divide-border">
                {admins.map((a) => {
                  const bId = String(a.branchId);
                  const bName = branchName.get(bId) ?? 'Deleted branch';
                  return (
                    <li key={String(a._id)} data-testid="admin-row" className="grid gap-x-4 gap-y-2 px-4 py-3 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_7rem_19rem] md:items-center">
                      <div className="min-w-0">
                        <p className="font-semibold">{a.name}</p>
                        <p className="truncate text-sm text-muted-foreground">{a.email}</p>
                      </div>
                      <p className="text-sm"><span className="text-muted-foreground md:hidden">Branch: </span>{bName}</p>
                      <div>
                        {a.active
                          ? <Badge className="bg-navy-100 text-navy-800">Active</Badge>
                          : <Badge variant="outline" className="border-dashed text-muted-foreground">Deactivated</Badge>}
                      </div>
                      <AdminRowActions admin={{ id: String(a._id), name: a.name, active: a.active, branchId: bId, branchName: bName }} branches={branches} />
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      </Page>
    </>
  );
}
