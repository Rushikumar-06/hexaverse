import { cn } from 'cn';
import { MatchStatus, Swatch } from '@/components/public/bits';

/** Match or event status: always a text label, colour only reinforces it. Same pills as the public site. */
export function StatusBadge({ status }: { status: string }) {
  return <MatchStatus status={status} className="h-6 px-2.5 text-[0.68rem]" />;
}

const PILL = 'inline-flex h-6 items-center rounded-full px-2.5 text-[0.68rem] font-extrabold tracking-[0.12em] whitespace-nowrap uppercase';

export function Visibility({ state }: { state: string }) {
  return state === 'published'
    ? <span className={cn(PILL, 'ring-1 ring-inset ring-gold/60 text-gold')}>Published</span>
    : <span className={cn(PILL, 'border border-dashed border-white/30 text-muted')}>Draft</span>;
}

/** House colour chip next to the name (the name carries the meaning). */
export function HouseName({ name, colour }: { name: string; colour: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <Swatch colour={colour} className="size-3" />
      {name}
    </span>
  );
}
