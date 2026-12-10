import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ExternalLink, KeyRound, LogOut } from 'lucide-react';
import mark from '../../../public/brand/hexaverse-mark.png';
import { BRAND } from '@/components/fest/brand';
import { CountUp, LiveDot } from '@/components/fest/motion';
import { LazyScene } from '@/components/three/LazyScene';
import { logoutAction } from './actions';
import { NavLinks, type NavItem } from './NavLinks';

/** One content column for the whole admin: the scope bar and page body share it, so their edges line up. */
export const adminColumn = 'mx-auto w-full max-w-6xl px-4 md:px-6 xl:px-10';

const ICON_BTN = 'flex size-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-raised hover:text-white';

function LogoutButton({ className }: { className?: string }) {
  return (
    <form action={logoutAction} className={className}>
      <button type="submit" className="tap flex h-11 w-full min-w-11 items-center justify-center gap-2 rounded-full bg-raised px-2 text-sm font-bold hover:bg-[#203670] sm:px-4">
        <LogOut aria-hidden className="size-4 shrink-0 text-gold" /><span className="sr-only sm:not-sr-only">Log out</span>
      </button>
    </form>
  );
}

/** Admin frame: a navy sidebar on lg+; on smaller screens a slim top bar and a bottom tab bar (like the public event nav).
 * A page with its own bottom bar (marked data-bottom-nav) hides this one, as public event pages do. */
export function Shell({ who, role, scope, nav, publicHref = '/', children }: { who: string; role: string; scope?: string; nav: NavItem[]; publicHref?: string; children: ReactNode }) {
  return (
    <div className="group/shell flex min-h-full flex-1 flex-col lg:flex-row">
      <aside className="sticky top-0 z-40 border-b border-white/8 bg-ground/95 pt-[env(safe-area-inset-top)] backdrop-blur-md lg:z-auto lg:flex lg:h-svh lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-b-0 lg:bg-surface lg:pt-0">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-1.5 px-4 md:px-6 lg:mx-0 lg:h-auto lg:px-5 lg:pt-6 lg:pb-5">
          <Link href={nav[0]?.href ?? '/admin'} className="group flex min-w-0 flex-1 items-center gap-2.5">
            <Image src={mark} alt="" sizes="(min-width: 1024px) 48px, 40px" className="h-10 w-auto shrink-0 transition-transform duration-300 group-hover:-rotate-6 lg:h-12" loading="eager" />
            <span className="min-w-0 leading-tight">
              <span className="display block text-2xl">{BRAND.name}</span>
              <span className="block truncate text-[0.68rem] font-extrabold tracking-[0.14em] text-gold uppercase lg:whitespace-normal">
                {role}{scope && <span className="hidden sm:inline"> · {scope}</span>}
              </span>
            </span>
          </Link>
          <Link href="/admin/change-password" title="Change password" className={`${ICON_BTN} lg:hidden`}>
            <KeyRound aria-hidden className="size-4" /><span className="sr-only">Password</span>
          </Link>
          <LogoutButton className="lg:hidden" />
        </div>
        <nav aria-label="Admin" className="hidden lg:block lg:flex-1 lg:px-3">
          <p className="px-3 pb-2 text-[0.68rem] font-extrabold tracking-[0.16em] text-muted uppercase">Menu</p>
          <NavLinks items={nav} />
        </nav>
        <div className="hidden flex-col gap-2 border-t border-white/8 p-4 lg:flex">
          <span className="flex min-w-0 items-center gap-3 px-1 py-1 text-sm font-bold">
            <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-gold font-display text-lg text-on-gold">{who.charAt(0).toUpperCase()}</span>
            <span className="truncate">{who}</span>
          </span>
          <a href={publicHref} target="_blank" className="flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-muted hover:bg-raised hover:text-white">
            <ExternalLink aria-hidden className="size-4" />View public site<span className="sr-only"> (opens in a new tab)</span>
          </a>
          <Link href="/admin/change-password" className="flex min-h-11 items-center gap-2 rounded-md px-3 text-sm font-semibold text-muted hover:bg-raised hover:text-white">
            <KeyRound aria-hidden className="size-4" />Password
          </Link>
          <LogoutButton />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
      {/* Outside the aside: its backdrop-filter would trap a fixed child. */}
      <nav aria-label="Admin" className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur group-has-[[data-bottom-nav]]/shell:hidden lg:hidden">
        <NavLinks items={nav} bottom />
      </nav>
    </div>
  );
}

/** The dim 3D crest behind a dashboard header or the login art; decorative, never behind inputs or tables. */
export function Backdrop({ className }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden opacity-35 ${className ?? ''}`}>
      <LazyScene
        scene="backdrop"
        label=""
        className="h-full w-full"
        fallback={<Image src={mark} alt="" sizes="480px" className="ml-auto h-full w-auto object-contain p-4 opacity-60" />}
      />
    </div>
  );
}

/** Page body: title row + content, consistent rhythm across admin pages. `band` puts the header on a surface band with the backdrop. */
export function Page({ title, kicker, intro, action, band, children }: { title: string; kicker?: string; intro?: ReactNode; action?: ReactNode; band?: boolean; children: ReactNode }) {
  const header = (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        {kicker && <p className="mb-2 text-sm font-extrabold tracking-[0.16em] text-gold uppercase">{kicker}</p>}
        <h1 className="display text-[clamp(2.25rem,7vw,4rem)] leading-[0.98] text-balance wrap-anywhere">{title}</h1>
        {intro && <div className="mt-3 max-w-prose text-base text-muted">{intro}</div>}
      </div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
  );
  return (
    <main className="flex-1">
      {band ? (
        <div className="relative isolate overflow-hidden border-b border-white/8 bg-surface">
          <Backdrop className="hidden md:block" />
          <div className={`${adminColumn} py-8 md:py-12`}>{header}</div>
        </div>
      ) : (
        <div className={`${adminColumn} pt-6 md:pt-10`}>{header}</div>
      )}
      <div className={`${adminColumn} pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] md:pt-8 lg:pb-16`}>{children}</div>
    </main>
  );
}

/** A section inside a page: poster heading, optional note and action on the right. */
export function Section({ title, note, action, children, className, id }: { title: ReactNode; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; id?: string }) {
  return (
    <section aria-labelledby={id} className={className}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id={id} className="display text-3xl">{title}</h2>
          {note && <p className="mt-1 text-sm text-muted">{note}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/** Number tile for overview pages. */
export function Stat({ label, value, tone, href }: { label: string; value: number | string; tone?: 'live' | 'warn'; href?: string }) {
  const on = Number(value) > 0;
  const body = (
    <>
      <span className="flex items-center gap-2 text-[0.72rem] font-extrabold tracking-[0.14em] text-muted uppercase">
        {tone === 'live' && on && <LiveDot />}
        {label}
      </span>
      <span className={`mt-2 block font-display text-5xl md:text-6xl ${tone === 'live' && on ? 'text-gold' : tone === 'warn' && on ? 'text-danger' : ''}`}>
        {typeof value === 'number' ? <CountUp value={value} /> : value}
      </span>
    </>
  );
  const cls = 'block rounded-lg bg-surface p-4 ring-1 ring-white/8 md:p-5';
  return href ? <Link href={href} className={`tap ${cls} hover:ring-gold/50`}>{body}</Link> : <div className={cls}>{body}</div>;
}
