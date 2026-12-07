'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, CalendarDays, LayoutDashboard, Users } from 'lucide-react';

const icons = { dashboard: LayoutDashboard, branches: Building2, admins: Users, events: CalendarDays };
export type NavItem = { href: string; label: string; icon: keyof typeof icons };

export function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <ul className="flex gap-1 overflow-x-auto md:flex-col">
      {items.map(({ href, label, icon }) => {
        const Icon = icons[icon];
        const active = path === href || path.startsWith(href + '/');
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className="flex h-11 items-center gap-3 border-2 border-transparent px-3.5 font-mono text-[0.72rem] font-bold tracking-[0.18em] whitespace-nowrap text-muted-foreground uppercase transition-[background-color,color,transform] duration-200 hover:translate-x-0.5 hover:bg-paper-deep hover:text-ink aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-paper aria-[current=page]:shadow-[4px_4px_0_var(--accent)] aria-[current=page]:hover:translate-x-0"
            >
              <Icon aria-hidden className="size-4" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
