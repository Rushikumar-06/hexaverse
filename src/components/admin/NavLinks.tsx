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
              className="flex h-10 items-center gap-2.5 rounded-lg px-3 text-sm whitespace-nowrap text-muted-foreground transition-colors duration-150 hover:bg-navy-100 hover:text-foreground aria-[current=page]:bg-card aria-[current=page]:font-semibold aria-[current=page]:text-foreground aria-[current=page]:shadow-[0_1px_2px_rgb(1_25_49/0.12)]"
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
