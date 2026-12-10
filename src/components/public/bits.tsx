import { cn } from 'cn';
import { Trophy } from 'lucide-react';
import { LiveDot } from '@/components/fest/motion';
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

const OUTLINE = 'ring-1 ring-inset ring-white/25 text-muted';
const STATUS: Record<string, { label: string; className: string; dot?: boolean }> = {
  upcoming: { label: 'Upcoming', className: OUTLINE },
  ongoing: { label: 'Live', className: 'bg-gold text-on-gold', dot: true },
  completed: { label: 'Done', className: 'bg-raised text-white' },
  postponed: { label: 'Postponed', className: OUTLINE },
  cancelled: { label: 'Cancelled', className: `${OUTLINE} line-through` },
};

const PILL = 'inline-flex h-7 shrink-0 items-center gap-2 rounded-full px-3 text-[0.72rem] font-extrabold tracking-[0.14em] uppercase whitespace-nowrap';

/** Match status as a text pill; gold is reserved for Live. */
export function MatchStatus({ status, className }: { status: string; className?: string }) {
  const s = STATUS[status] ?? STATUS.upcoming;
  return (
    <span className={cn(PILL, s.className, className)}>
      {s.dot && <LiveDot className="text-on-gold" />}
      {s.label}
    </span>
  );
}

const LIFECYCLE: Record<string, string> = { upcoming: 'Upcoming', ongoing: 'Ongoing', completed: 'Completed' };

/** Event lifecycle pill. */
export function Lifecycle({ status }: { status: string }) {
  return (
    <span className={cn(PILL, 'h-8 px-3.5', status === 'ongoing' ? 'bg-gold text-on-gold' : status === 'completed' ? 'bg-raised text-white' : OUTLINE)}>
      {status === 'ongoing' && <LiveDot className="text-on-gold" />}
      {LIFECYCLE[status] ?? status}
    </span>
  );
}

/** House colour chip beside the name: the name carries the meaning. The ring keeps navy or gold houses visible. */
export function Swatch({ colour, className }: { colour?: string; className?: string }) {
  return <span aria-hidden className={cn('inline-block size-3.5 shrink-0 rounded-full ring-1 ring-white/20', className)} style={{ background: colour ?? 'transparent' }} />;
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

export function HouseLogo({ house, size, priority }: {
  house?: { name: string; colour?: string; logoMediaId?: Ref } | null;
  size: number;
  priority?: boolean;
}) {
  const initial = house?.name.trim().charAt(0).toUpperCase() || '?';
  if (house?.logoMediaId) {
    return (
      <span className="block shrink-0" style={{ width: size, height: size, fontSize: size * 0.45 }}>
        <MediaImg id={house.logoMediaId} alt="" fallback={initial} width={size} height={size} sizes={`${size}px`} priority={priority}
          className="grid size-full place-items-center rounded-lg border border-white/15 bg-white object-contain p-[8%] font-display text-on-gold" />
      </span>
    );
  }
  return (
    <span aria-hidden className="grid shrink-0 place-items-center rounded-lg border border-white/20 bg-raised font-display text-white"
      style={{ width: size, height: size, borderBottomColor: house?.colour, fontSize: size * 0.45 }}>
      {initial}
    </span>
  );
}

export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-surface px-6 py-14 text-center ring-1 ring-white/6">
      <Trophy aria-hidden className="mx-auto mb-4 size-9 text-gold" />
      <p className="display text-3xl">{title}</p>
      {children && <div className="mx-auto mt-2 max-w-[46ch] text-base text-muted">{children}</div>}
    </div>
  );
}

export function PageTitle({ children, aside, className }: { children: React.ReactNode; aside?: React.ReactNode; className?: string }) {
  return (
    <div className={cn('mt-12 mb-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-2', className)}>
      <h2 className="display text-[clamp(2.25rem,6vw,3.5rem)] leading-[0.95] text-balance break-words">{children}</h2>
      {aside && <div className="text-sm font-bold tracking-[0.14em] text-muted uppercase">{aside}</div>}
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
