import { Page } from '@/components/admin/Shell';
import { ScopeBar } from '@/components/admin/ScopeBar';
import { Badge } from '@/components/ui/badge';
import { Branch, Event } from '@/models';
import type { Actor } from '@/services/guard';
import { listVolunteers } from '@/services/users';
import { AdminCreateForm } from './AdminCreateForm';
import { AdminRowActions } from './AdminRowActions';
import { VolunteerLogSection } from './VolunteerLogSection';

/** Volunteers page for both roles: Super Admin sees every event, Branch Admin only their branch's. */
export async function VolunteersPanel({ actor, crumbs, path, page }: { actor: Actor; crumbs: { label: string; href?: string }[]; path: string; page: number }) {
  const own = actor.role === 'branch_admin' ? { branchId: actor.branchId } : {};
  const [volunteers, eventDocs, branchDocs] = await Promise.all([
    listVolunteers(actor),
    Event.find({ ...own, deletionState: 'active' }).sort({ startDate: -1, name: 1 }).select('name branchId').lean(),
    Branch.find({ deletionState: 'active' }).select('name').lean(),
  ]);
  const branchName = new Map(branchDocs.map((b) => [String(b._id), b.name]));
  const events = eventDocs
    .filter((e) => branchName.has(String(e.branchId)))
    .map((e) => ({ id: String(e._id), name: actor.role === 'super_admin' ? `${branchName.get(String(e.branchId))} · ${e.name}` : e.name }));
  const eventName = new Map(events.map((e) => [e.id, e.name]));

  return (
    <>
      <ScopeBar items={[...crumbs, { label: 'Volunteers' }]} />
      <Page kicker={actor.role === 'super_admin' ? 'Super admin' : 'Branch admin'} title="Volunteers" intro="A volunteer can update matches and post points in the one event they are assigned to, and nothing else. Every change they make is logged below. Deactivate someone to sign them out at once.">
        <div className="grid min-w-0 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_24rem] xl:gap-10">
          <section aria-labelledby="add" className="order-last min-w-0 scroll-mt-20 xl:sticky xl:top-6">
            <h2 id="add" className="display mb-4 text-2xl">Add a volunteer</h2>
            <AdminCreateForm kind="volunteer" branches={events} />
          </section>
          <section aria-labelledby="all" className="min-w-0">
            <h2 id="all" className="display mb-4 text-2xl">All volunteers <span className="font-sans text-base font-semibold text-muted">({volunteers.length})</span></h2>
            {volunteers.length === 0 ? (
              <p className="rounded-lg border border-dashed border-white/15 bg-surface p-5 text-muted sm:p-8 sm:text-center">No volunteers yet.</p>
            ) : (
              <ul className="divide-y divide-white/8 overflow-hidden rounded-lg bg-surface ring-1 ring-white/8">
                {volunteers.map((u) => {
                  const eId = String(u.eventId);
                  const eName = eventName.get(eId) ?? 'Deleted event';
                  return (
                    <li key={String(u._id)} data-testid="volunteer-row" className={`flex flex-col gap-3 border-l-4 px-4 py-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6 sm:px-5 ${u.active ? 'border-transparent' : 'border-danger/50 bg-raised/40'}`}>
                      <div className="min-w-0 flex-1 sm:basis-60">
                        <p className="flex flex-wrap items-center gap-2 font-semibold wrap-anywhere">
                          {u.name}
                          {u.active
                            ? <Badge className="bg-gold text-[0.7rem] font-extrabold tracking-[0.12em] text-on-gold uppercase">Active</Badge>
                            : <Badge variant="outline" className="border-dashed text-muted">Deactivated</Badge>}
                        </p>
                        <p className="text-sm text-muted wrap-anywhere">{u.email} · <span className="text-foreground">{eName}</span></p>
                      </div>
                      <AdminRowActions kind="volunteer" admin={{ id: String(u._id), name: u.name, active: u.active, branchId: eId, branchName: eName }} branches={events} />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
        <VolunteerLogSection actor={actor} page={page} path={path} eventName={eventName} />
      </Page>
    </>
  );
}
