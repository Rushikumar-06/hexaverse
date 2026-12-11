import { Shell } from '@/components/admin/Shell';
import type { NavItem } from '@/components/admin/NavLinks';
import { Branch, Event } from '@/models';
import { pageActor } from '@/services/guard';

export default async function BranchAdminLayout({ children }: { children: React.ReactNode }) {
  const actor = await pageActor(['branch_admin', 'volunteer']);
  const [branch, event] = await Promise.all([
    Branch.findById(actor.branchId).select('name').lean(),
    actor.eventId ? Event.findById(actor.eventId).select('name').lean() : null,
  ]);
  const nav: NavItem[] = actor.role === 'volunteer'
    ? [{ href: `/admin/events/${actor.eventId}`, label: 'My event', icon: 'events' }]
    : [{ href: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' }, { href: '/admin/events', label: 'Events', icon: 'events' }, { href: '/admin/volunteers', label: 'Volunteers', icon: 'admins' }];
  return (
    <Shell who={actor.name} role={actor.role === 'volunteer' ? 'Volunteer' : 'Branch Admin'} scope={event ? `${branch?.name} · ${event.name}` : branch?.name} nav={nav}>
      {children}
    </Shell>
  );
}
