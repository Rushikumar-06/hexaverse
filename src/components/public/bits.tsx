import { cn } from 'cn';
import type { getPublicLookups } from '@/services/public';
import { formatDay } from '@/lib/time';
import { SafeImg } from './SafeImg';

type Lookups = Awaited<ReturnType<typeof getPublicLookups>>;
type Ref = { toString(): string } | null | undefined;

/** Id → record maps, so a list of matches resolves names without extra queries. */
export function indexLookups(l: Lookups) {
  const by = <T extends { _id: Ref }>(xs: T[]) => new Map(xs.map((x) => [String(x._id), x]));
  return { house: by(l.houses), sport: by(l.sports) };
}
export type Index = ReturnType<typeof indexLookups>;

const STATUS: Record<string, { label: string; className: string; dot?: boolean }> = {
  upcoming: { label: 'Upcoming', className: 'border-2 border-dashed border-ink-faint bg-paper-deep text-ink-soft' },
  ongoing: { label: 'Live', className: 'stamp border-ink bg-accent text-ink', dot: true },
  completed: { label: 'Done', className: 'border-2 border-ink bg-ink text-paper' },
  postponed: { label: 'Postponed', className: 'border-2 border-dashed border-ink-faint text-ink-faint' },
  cancelled: { label: 'Cancelled', className: 'border-2 border-ink-faint text-ink-faint line-through' },
};

/** Match status as a text stamp; the single accent is reserved for Live. */
export function MatchStatus({ status, className }: { status: string; className?: string }) {
  const s = STATUS[status] ?? STATUS.upcoming;
  return (
    <span className={cn('inline-flex h-7 shrink-0 items-center gap-2 px-3 font-mono text-[0.7rem] font-bold tracking-[0.2em] uppercase whitespace-nowrap', s.className, className)}>
      {s.dot && <span aria-hidden className="live-dot" />}
      {s.label}
    </span>
  );
}

const LIFECYCLE: Record<string, string> = { upcoming: 'Upcoming', ongoing: 'Ongoing', completed: 'Completed' };

/** Event lifecycle, for use on ink grounds. */
export function Lifecycle({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-8 items-center gap-2 border-2 px-3.5 font-mono text-[0.7rem] font-bold tracking-[0.2em] uppercase',
        status === 'ongoing' ? 'border-accent bg-accent text-ink' : status === 'completed' ? 'border-paper bg-paper text-ink' : 'border-paper/40 text-paper',
      )}
    >
      {status === 'ongoing' && <span aria-hidden className="live-dot" />}
      {LIFECYCLE[status] ?? status}
    </span>
  );
}

/** House colour chip beside the name: the name carries the meaning. */
export function Swatch({ colour, className }: { colour?: string; className?: string }) {
  return <span aria-hidden className={cn('inline-block size-3.5 shrink-0 rounded-[4px] shadow-[0_0_0_1px_var(--ink)]', className)} style={{ background: colour ?? 'transparent' }} />;
}

const WIDTHS = [320, 640, 1280];

/** Publication-checked image from the media route, sized by the browser. */
export function MediaImg({ id, alt, width, height, sizes, className, priority, fallback }: {
  id: Ref; alt: string; width: number; height: number; sizes: string; className?: string; priority?: boolean; fallback?: string;
}) {
  if (!id) return null;
  const src = (w: number) => `/api/public/media/${String(id)}?w=${w}`;
  // Plain <img> inside SafeImg: the media route already resizes, and next/image would re-proxy a no-store response.
  // SafeImg swaps a broken load for a flat placeholder instead of a broken-image icon.
  return (
    <SafeImg
      src={src(640)}
      srcSet={WIDTHS.map((w) => `${src(w)} ${w}w`).join(', ')}
      sizes={sizes}
      alt={alt}
      width={width}
      height={height}
      fallback={fallback}
      eager={priority}
      className={className}
    />
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="border-[3px] border-dashed border-ink bg-paper px-6 py-12 text-center">
      <span aria-hidden className="mx-auto mb-4 block size-10 rotate-45 border-[3px] border-ink bg-accent" />
      <p className="display text-2xl">{title}</p>
      {children && <div className="mt-1 text-base text-ink-soft">{children}</div>}
    </div>
  );
}

export function PageTitle({ children, aside, className }: { children: React.ReactNode; aside?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('mt-10 mb-5 border-b-[3px] border-ink pb-4', className)}>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <h2 className="display text-4xl text-balance md:text-5xl">{children}</h2>
        {aside && <div className="mono text-[0.72rem] font-bold tracking-[0.2em] text-ink-soft uppercase">{aside}</div>}
      </div>
    </div>
  );
}

/** Plain admin-written text: line breaks kept, never parsed as HTML. */
export function Prose({ text }: { text: string }) {
  return <p className="max-w-[70ch] text-base leading-relaxed whitespace-pre-wrap">{text}</p>;
}

/** "10 Dec 2026" or "10 Dec 2026 – 12 Dec 2026". */
export function dateRange(start: string, end: string) {
  return start === end ? formatDay(start) : `${formatDay(start)} – ${formatDay(end)}`;
}
