'use client';
import { animate, inView } from 'motion';
import { MotionConfig, useInView, useReducedMotion } from 'motion/react';
import { Children, useEffect, useRef, type ReactNode } from 'react';
import { clampPct } from '@/lib/clamp-pct';

export { clampPct };

const EASE = [0.2, 0.8, 0.2, 1] as const;

export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/**
 * Runs `enter` once when `el` scrolls into view, but only if it starts below the fold: the server HTML is
 * always visible, so nothing waits for hydration, and on-screen content never flashes.
 */
function useEntrance(ref: React.RefObject<HTMLElement | null>, hide: (el: HTMLElement) => void, enter: (el: HTMLElement) => void, watchParent = false) {
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (el.getBoundingClientRect().top < innerHeight) return;
    hide(el);
    // A scaled-to-zero element has no area to intersect, so bars watch their track instead.
    return inView(watchParent ? el.parentElement! : el, () => { enter(el); }, { margin: '0px 0px -8% 0px' });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
}

/** Fades and rises 40px when scrolled into view, once. */
export function Rise({ children, delay = 0, as: T = 'div', className }: { children: ReactNode; delay?: number; as?: 'div' | 'li' | 'section'; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  useEntrance(ref, (el) => { el.style.opacity = '0'; el.style.transform = 'translateY(40px)'; },
    (el) => animate(el, { opacity: 1, transform: 'translateY(0px)' }, { duration: 0.7, ease: EASE, delay }));
  return <T ref={ref as never} className={className}>{children}</T>;
}

/** Children rise 80ms apart. */
export function Stagger({ children, className, as = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'li' | 'section' }) {
  return (
    <div className={className}>
      {Children.map(children, (c, i) => c && <Rise as={as} delay={Math.min(i, 8) * 0.08}>{c}</Rise>)}
    </div>
  );
}

/** Counts up from 0 when in view; the server-rendered text is the final value. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  const fmt = (n: number) => Math.round(n).toLocaleString('en-IN');
  useEffect(() => {
    if (!inView || reduce || !ref.current) return;
    const el = ref.current;
    const c = animate(0, value, { duration: 1.1, ease: EASE, onUpdate: (v) => { el.textContent = fmt(v); } });
    return () => c.stop();
  }, [inView, reduce, value]);
  return <span ref={ref} className={`tabular-nums ${className ?? ''}`}>{fmt(value)}</span>;
}

/** A bar in `colour` filled to `pct` of the track; grows from zero at first paint or when scrolled into view. */
export function FillBar({ pct, colour, className }: { pct: number; colour: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEntrance(ref, (el) => { el.style.animation = 'none'; el.style.transform = 'scaleX(0)'; },
    (el) => animate(el, { transform: 'scaleX(1)' }, { duration: 0.9, ease: EASE, delay: 0.1 }), true);
  return (
    <span aria-hidden className={`block h-2.5 overflow-hidden rounded-full bg-white/10 ${className ?? ''}`}>
      <span ref={ref} className="bar-fill block h-full rounded-full ring-1 ring-white/20 ring-inset" style={{ width: `${clampPct(pct)}%`, background: colour }} />
    </span>
  );
}

/** Pulsing gold live dot. */
export function LiveDot({ className }: { className?: string }) {
  return <span aria-hidden className={`live-dot ${className ?? 'text-gold'}`} />;
}

/**
 * Poster headline: each line rises out of a clip, 80ms apart. Pure CSS so it starts at first paint
 * (no wait for hydration); the accessible name is the lines' plain text.
 */
export function HeadlineRise({ lines, className, as: H = 'h1' }: { lines: ReactNode[]; className?: string; as?: 'h1' | 'h2' }) {
  return (
    <H className={className}>
      {lines.map((l, i) => (
        <span key={i} className="hl-clip">
          <span className="hl-line" style={{ animationDelay: `${i * 80}ms` }}>{l}</span>
          {i < lines.length - 1 && ' '}
        </span>
      ))}
    </H>
  );
}
