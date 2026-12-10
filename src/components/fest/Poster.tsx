import Link from 'next/link';
import type { ReactNode } from 'react';
import { HeadlineRise } from './motion';

const TAP = 'tap';

/** Classes for a pill chip, for links that need their own attributes. */
export const chipClass = (active?: boolean) =>
  `${TAP} inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-bold whitespace-nowrap ${active ? 'bg-gold text-on-gold' : 'bg-raised text-white hover:bg-[#203670]'}`;

/**
 * The poster hero: eyebrow, big Anton headline (key line in gold by the caller), optional sub and actions.
 * The art bleeds in from the right behind a mask on md+, and sits above the copy on phones.
 */
export function PosterHero({ eyebrow, lines, sub, actions, art, decor, as = 'h1', compact, children }: {
  eyebrow?: ReactNode; lines: ReactNode[]; sub?: ReactNode; actions?: ReactNode;
  art?: 'athletes' | ReactNode; decor?: ReactNode; as?: 'h1' | 'h2';
  /** Inner-page heading with smaller type and no background art. */
  compact?: boolean; children?: ReactNode;
}) {
  return (
    <section className={`poster-hero relative isolate flex flex-col overflow-hidden bg-ground md:flex-row md:items-center ${compact ? '' : 'md:min-h-[min(78vh,720px)]'}`}>
      {!compact && art && (
        <div className="poster-art-wrap">
          <div className="poster-art">{art === 'athletes' ? <div className="poster-athletes" /> : art}</div>
        </div>
      )}
      {!compact && decor && <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 items-center justify-end pr-[4vw] md:flex">{decor}</div>}
      <div className={`relative mx-auto w-full max-w-6xl px-4 md:px-6 ${compact ? 'py-4 md:py-6' : 'pt-2 pb-12 md:py-24'}`}>
        <div className={compact ? undefined : 'max-w-[min(100%,40rem)]'}>
          {eyebrow && <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-bold tracking-[0.16em] text-gold uppercase">{eyebrow}</div>}
          <HeadlineRise as={as} lines={lines} className={`display leading-[0.92] break-words text-white ${compact ? 'mt-2 text-3xl md:text-4xl' : 'mt-4 text-[clamp(3rem,10.5vw,6.5rem)]'}`} />
          {sub && <div className={`max-w-[46ch] leading-relaxed text-muted ${compact ? 'mt-2 text-base' : 'mt-5 text-lg'}`}>{sub}</div>}
          {actions && <div className="mt-8 flex flex-wrap gap-3">{actions}</div>}
          {children}
        </div>
      </div>
    </section>
  );
}

/** Full-bleed surface band. */
export function SectionBand({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section className={`bg-surface ${className ?? ''}`}>
      <div className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">{children}</div>
    </section>
  );
}

/** A rounded panel with an optional poster-style title. */
export function Panel({ title, icon, action, children, className }: { title?: ReactNode; icon?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg p-5 ring-1 ring-white/6 md:p-6 ${className ?? 'bg-surface'}`}>
      {title && (
        <header className="mb-4 flex items-center justify-between gap-3">
          <h2 className="display flex items-center gap-2.5 text-2xl md:text-3xl">{icon && <span className="text-gold">{icon}</span>}{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

/** Pill chip: a link when `href` is given; gold when active. */
export function Chip({ href, active, children, className }: { href?: string; active?: boolean; children: ReactNode; className?: string }) {
  const cls = `${chipClass(active)} ${className ?? ''}`;
  return href ? <Link href={href} aria-current={active ? 'page' : undefined} className={cls}>{children}</Link> : <span className={cls}>{children}</span>;
}

/** The main gold pill action. */
export function GoldButton({ href, onClick, children, className, type = 'button' }: { href?: string; onClick?: () => void; children: ReactNode; className?: string; type?: 'button' | 'submit' }) {
  const cls = `${TAP} inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-gold px-6 text-base font-extrabold text-on-gold hover:bg-[#ffd25e] [&>svg]:size-5 ${className ?? ''}`;
  return href ? <Link href={href} className={cls}>{children}</Link> : <button type={type} onClick={onClick} className={cls}>{children}</button>;
}
