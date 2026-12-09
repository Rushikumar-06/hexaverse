'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, CalendarDays, LayoutDashboard, Users } from 'lucide-react';

const icons = { dashboard: LayoutDashboard, branches: Building2, admins: Users, events: CalendarDays };
export type NavItem = { href: string; label: string; icon: keyof typeof icons };

export function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <ul className="flex gap-1 md:flex-col">
      {items.map(({ href, label, icon }) => {
        const Icon = icons[icon];
        const active = path === href || path.startsWith(href + '/');
        return (
          <li key={href} className="min-w-0 flex-1 md:flex-none">
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className="flex h-11 items-center justify-center gap-1.5 rounded-sm px-1 text-sm font-semibold text-muted-foreground md:justify-start md:gap-3 md:px-3.5 transition-[background-color,color,transform] duration-200 hover:translate-x-0.5 hover:bg-paper-deep hover:text-ink aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-paper aria-[current=page]:shadow-[inset_0_-3px_var(--accent)] aria-[current=page]:hover:translate-x-0"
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
