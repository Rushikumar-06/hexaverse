import { cn } from 'cn';
import type { getPublicLookups } from '@/services/public';
import { formatDay } from '@/lib/time';

type Lookups = Awaited<ReturnType<typeof getPublicLookups>>;
type Ref = { toString(): string } | null | undefined;

/** Id → record maps, so a list of matches resolves names without extra queries. */
export function indexLookups(l: Lookups) {
  const by = <T extends { _id: Ref }>(xs: T[]) => new Map(xs.map((x) => [String(x._id), x]));
  return { house: by(l.houses), sport: by(l.sports), category: by(l.categories), round: by(l.rounds) };
}
export type Index = ReturnType<typeof indexLookups>;

const STATUS: Record<string, { label: string; className: string }> = {
  upcoming: { label: 'Upcoming', className: 'bg-(--status-upcoming-bg) text-(--status-upcoming-fg)' },
  ongoing: { label: 'Live', className: 'bg-(--status-ongoing-bg) text-(--status-ongoing-fg)' },
  completed: { label: 'Final', className: 'bg-(--status-completed-bg) text-(--status-completed-fg)' },
  postponed: { label: 'Postponed', className: 'border border-dashed border-input text-(--status-postponed-fg)' },
  cancelled: { label: 'Cancelled', className: 'border border-input text-(--status-cancelled-fg) line-through' },
};

/** Match status as a text pill; live ice is reserved for Live. */
export function MatchStatus({ status, className }: { status: string; className?: string }) {
  const s = STATUS[status] ?? STATUS.upcoming;
  return (
    <span className={cn('inline-flex h-7 shrink-0 items-center gap-2 rounded-full px-3 text-[0.75rem] font-bold tracking-[0.12em] uppercase whitespace-nowrap', s.className, className)}>
      {status === 'ongoing' && <span aria-hidden className="live-dot" />}
      {s.label}
    </span>
  );
}

const LIFECYCLE: Record<string, string> = { upcoming: 'Upcoming', ongoing: 'Ongoing', completed: 'Completed' };

/** Event lifecycle on a navy field. */
export function Lifecycle({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-8 items-center gap-2 rounded-full px-3.5 text-[0.75rem] font-bold tracking-[0.12em] uppercase',
        status === 'ongoing' ? 'bg-live-400 text-navy-950' : status === 'completed' ? 'bg-white text-navy-950' : 'border border-white/30 text-white',
      )}
    >
      {status === 'ongoing' && <span aria-hidden className="live-dot" />}
      {LIFECYCLE[status] ?? status}
    </span>
  );
}

/** House colour swatch beside the name: the name carries the meaning. */
export function Swatch({ colour, className }: { colour?: string; className?: string }) {
  return <span aria-hidden className={cn('inline-block size-3.5 shrink-0 rounded-full ring-2 ring-white shadow-[0_0_0_1px_rgb(1_25_49/0.2)]', className)} style={{ background: colour ?? 'transparent' }} />;
}

const WIDTHS = [320, 640, 1280];

/** Publication-checked image from the media route, sized by the browser. */
export function MediaImg({ id, alt, width, height, sizes, className, priority }: {
  id: Ref; alt: string; width: number; height: number; sizes: string; className?: string; priority?: boolean;
}) {
  if (!id) return null;
  const src = (w: number) => `/api/public/media/${String(id)}?w=${w}`;
  return (
    // Plain <img>: the media route already resizes, and next/image would re-proxy a no-store response.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src(640)}
      srcSet={WIDTHS.map((w) => `${src(w)} ${w}w`).join(', ')}
      sizes={sizes}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      className={cn('bg-navy-100 object-cover', className)}
    />
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-navy-200 bg-white/60 px-6 py-12 text-center">
      <span aria-hidden className="mx-auto mb-4 block size-10 rotate-45 rounded-lg border-2 border-navy-200" />
      <p className="display text-2xl">{title}</p>
      {children && <div className="mt-1 text-base text-muted-foreground">{children}</div>}
    </div>
  );
}

export function PageTitle({ children, aside, className }: { children: React.ReactNode; aside?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('mt-10 mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2', className)}>
      <h2 className="display text-4xl text-balance md:text-5xl">{children}</h2>
      {aside}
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
