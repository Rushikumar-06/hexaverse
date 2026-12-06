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
              className="flex h-11 items-center gap-3 rounded-xl px-3.5 text-[0.9375rem] font-medium whitespace-nowrap text-muted-foreground transition-[background-color,color,transform] duration-200 hover:translate-x-0.5 hover:bg-navy-50 hover:text-foreground aria-[current=page]:bg-navy-950 aria-[current=page]:font-semibold aria-[current=page]:text-white aria-[current=page]:shadow-md aria-[current=page]:hover:translate-x-0"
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
