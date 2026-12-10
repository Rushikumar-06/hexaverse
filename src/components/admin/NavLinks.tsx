'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Building2, CalendarDays, LayoutDashboard, Users } from 'lucide-react';

const icons = { dashboard: LayoutDashboard, branches: Building2, admins: Users, events: CalendarDays };
export type NavItem = { href: string; label: string; icon: keyof typeof icons };

export function NavLinks({ items }: { items: NavItem[] }) {
  const path = usePathname();
  return (
    <ul className="flex gap-1.5 overflow-x-auto lg:flex-col lg:gap-1">
      {items.map(({ href, label, icon }) => {
        const Icon = icons[icon];
        const active = path === href || path.startsWith(href + '/');
        return (
          <li key={href} className="min-w-0 flex-1 lg:flex-none">
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className="tap flex h-11 items-center justify-center gap-2 rounded-full px-3 text-sm font-bold whitespace-nowrap text-muted transition-colors hover:bg-raised hover:text-white lg:justify-start lg:px-4 aria-[current=page]:bg-gold aria-[current=page]:text-on-gold"
            >
              <Icon aria-hidden className="size-4 shrink-0" />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
