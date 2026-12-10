'use client';
import { animate, motion, MotionConfig, useInView, useReducedMotion } from 'motion/react';
import { Children, useEffect, useRef, type ReactNode } from 'react';
import { clampPct } from '@/lib/clamp-pct';

export { clampPct };

const EASE = [0.2, 0.8, 0.2, 1] as const;

export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

/** Fades and rises 40px when scrolled into view, once. */
export function Rise({ children, delay = 0, as = 'div', className }: { children: ReactNode; delay?: number; as?: 'div' | 'li' | 'section'; className?: string }) {
  const M = motion[as];
  return (
    <M data-rise className={className} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -10% 0px' }} transition={{ duration: 0.7, ease: EASE, delay }}>
      {children}
    </M>
  );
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

/** A bar in `colour` filled to `pct` of the track, growing from zero in view. */
export function FillBar({ pct, colour, className }: { pct: number; colour: string; className?: string }) {
  return (
    <span aria-hidden className={`block h-2.5 overflow-hidden rounded-full bg-white/10 ${className ?? ''}`}>
      <motion.span
        className="block h-full origin-left rounded-full ring-1 ring-white/20 ring-inset"
        style={{ width: `${clampPct(pct)}%`, background: colour }}
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, ease: EASE, delay: 0.15 }}
      />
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
