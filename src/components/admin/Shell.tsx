import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ExternalLink, KeyRound, LogOut } from 'lucide-react';
import mark from '../../../public/brand/hexaverse-mark.png';
import { logoutAction } from './actions';
import { NavLinks, type NavItem } from './NavLinks';

/** One content column for the whole admin: the scope bar and page body share it, so their edges line up. */
export const adminColumn = 'mx-auto w-full max-w-6xl px-4 md:px-8 xl:px-10';

export function Shell({ who, roleLine, nav, publicHref = '/', children }: { who: string; roleLine: string; nav: NavItem[]; publicHref?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="field border-b-2 border-accent">
        <div className="flex h-16 items-center gap-3 px-4 md:px-6">
          <Link href={nav[0]?.href ?? '/admin'} className="group flex min-w-0 flex-1 items-center gap-3">
            <Image src={mark} alt="Hexavers NIAT Sports Fest" sizes="48px" className="h-10 w-auto shrink-0 transition-transform duration-500 group-hover:-rotate-6" priority />
            <span className="min-w-0 leading-tight">
              <span className="display block text-2xl italic">Hexavers</span>
              <span className="kicker block truncate text-[0.625rem] text-paper/70">{roleLine}</span>
            </span>
          </Link>
          <span className="hidden items-center gap-2.5 border-2 border-paper/25 py-1 pr-4 pl-1 text-sm md:flex">
            <span aria-hidden className="flex size-8 items-center justify-center bg-accent font-bold text-ink">{who.charAt(0).toUpperCase()}</span>
            {who}
          </span>
          <Link href="/admin/change-password" title="Change password" className="flex size-11 items-center justify-center text-paper/70 transition-colors hover:bg-paper/10 hover:text-paper">
            <KeyRound aria-hidden className="size-4" /><span className="sr-only">Password</span>
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="press flex h-11 items-center gap-2 border-2 border-paper/25 px-4 font-mono text-[0.7rem] font-bold tracking-[0.2em] uppercase hover:bg-paper/10">
              <LogOut aria-hidden className="size-4" /><span className="sr-only sm:not-sr-only">Log out</span>
            </button>
          </form>
        </div>
      </header>
      <div className="flex flex-1 flex-col md:flex-row">
        <nav aria-label="Admin" className="border-b border-hairline bg-card md:w-60 md:shrink-0 md:border-r md:border-b-0">
          <div className="flex flex-col md:sticky md:top-0 md:min-h-[calc(100svh-4rem)] md:p-4">
            <p className="kicker hidden px-3.5 pt-2 pb-3 text-[0.6875rem] text-muted-foreground md:block">Menu</p>
            <div className="px-2 py-2 md:p-0">
              <NavLinks items={nav} />
            </div>
            <a href={publicHref} target="_blank" className="mt-auto hidden items-center gap-2 border-t-2 border-hairline px-3.5 py-3 text-sm font-semibold text-muted-foreground transition-colors hover:bg-paper-deep hover:text-ink md:flex">
              <ExternalLink aria-hidden className="size-4" />View public site<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </div>
        </nav>
        <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      </div>
    </div>
  );
}

/** Page body: title row + content, consistent rhythm across admin pages. */
export function Page({ title, kicker, intro, action, children }: { title: string; kicker?: string; intro?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <main className={`${adminColumn} pt-5 pb-16 md:pt-10`}>
      <div className="enter mb-6 md:mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          {kicker && <p className="kicker mb-2 text-ink-soft"><span aria-hidden className="mr-2 inline-block h-2 w-6 bg-accent" />{kicker}</p>}
          <h1 className="display text-4xl text-balance md:text-5xl">{title}</h1>
          {intro && <div className="mt-3 max-w-prose text-base text-muted-foreground">{intro}</div>}
        </div>
        {action && <div className="flex flex-wrap gap-2">{action}</div>}
      </div>
      {children}
    </main>
  );
}

/** A section inside a page: small display heading, optional note and action on the right. */
export function Section({ title, note, action, children, className, id }: { title: ReactNode; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section aria-labelledby={id} className={className}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id={id} className="display text-2xl">{title}</h2>
          {note && <p className="mt-1 text-sm text-muted-foreground">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Number tile for overview pages. */
export function Stat({ label, value, tone, href }: { label: string; value: number | string; tone?: 'live' | 'warn'; href?: string }) {
  const body = (
    <>
      <span className="kicker flex items-center gap-2 text-[0.6875rem] text-muted-foreground">
        {tone === 'live' && Number(value) > 0 && <span aria-hidden className="live-dot text-accent" />}
        {label}
      </span>
      <span className={`mono mt-2 block text-4xl md:text-5xl font-extrabold ${tone === 'live' && Number(value) > 0 ? 'text-ink' : tone === 'warn' && Number(value) > 0 ? 'text-destructive' : ''}`}>{value}</span>
    </>
  );
  return href ? <Link href={href} className="surface lift block p-4 md:p-5">{body}</Link> : <div className="surface p-4 md:p-5">{body}</div>;
}
