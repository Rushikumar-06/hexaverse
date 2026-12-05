import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { KeyRound, LogOut } from 'lucide-react';
import { logoutAction } from './actions';
import { NavLinks, type NavItem } from './NavLinks';

export function Shell({ who, roleLine, nav, children }: { who: string; roleLine: string; nav: NavItem[]; children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="bg-brand-field text-brand-field-foreground">
        <div className="flex items-center gap-3 px-4 py-2.5 md:px-6">
          <Image src="/brand/hexaverse-logo.png" alt="Hexaverse 3.0 NIAT Sports Fest" width={66} height={44} className="h-11 w-[66px] rounded-md object-cover" priority />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="hidden font-bold sm:block">Hexaverse 3.0</p>
            <p className="text-sm text-muted-on-navy">{roleLine}</p>
          </div>
          <span className="hidden text-sm text-muted-on-navy sm:inline">{who}</span>
          <Link href="/admin/change-password" className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm text-azure-400 hover:bg-navy-800">
            <KeyRound aria-hidden className="size-4" /><span className="sr-only sm:not-sr-only">Password</span>
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold hover:bg-navy-800">
              <LogOut aria-hidden className="size-4" />Log out
            </button>
          </form>
        </div>
      </header>
      <div className="flex flex-1 flex-col md:flex-row">
        <nav aria-label="Admin" className="border-b border-border bg-navy-100 p-2 md:w-56 md:shrink-0 md:border-r md:border-b-0 md:p-3">
          <NavLinks items={nav} />
        </nav>
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}

/** Page body: title row + content, consistent rhythm across admin pages. */
export function Page({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pt-8 pb-16 md:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-balance">{title}</h1>
        {action}
      </div>
      {children}
    </main>
  );
}
