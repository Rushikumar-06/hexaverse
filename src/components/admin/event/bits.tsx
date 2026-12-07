import { cn } from 'cn';

const STATUS: Record<string, { label: string; className: string }> = {
  upcoming: { label: 'Upcoming', className: 'border-2 border-dashed border-ink-faint bg-paper-deep text-ink-soft' },
  ongoing: { label: 'Live', className: 'border-2 border-ink bg-accent text-ink' },
  completed: { label: 'Final', className: 'border-2 border-ink bg-ink text-paper' },
  postponed: { label: 'Postponed', className: 'border-2 border-dashed border-ink-faint text-ink-faint' },
  cancelled: { label: 'Cancelled', className: 'border-2 border-ink-faint text-ink-faint line-through' },
};

/** Match or event status: always a text label, colour only reinforces it. */
export function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status] ?? STATUS.upcoming;
  return <span className={cn('inline-flex h-6 items-center px-2.5 font-mono text-[0.7rem] font-bold tracking-[0.2em] whitespace-nowrap uppercase', s.className)}>{s.label}</span>;
}

export function Visibility({ state }: { state: string }) {
  return state === 'published'
    ? <span className="inline-flex h-6 items-center border-2 border-ink bg-accent px-2.5 font-mono text-[0.7rem] font-bold tracking-[0.2em] text-ink uppercase">Published</span>
    : <span className="inline-flex h-6 items-center border-2 border-dashed border-ink-faint px-2.5 font-mono text-[0.7rem] font-bold tracking-[0.2em] text-muted-foreground uppercase">Draft</span>;
}

/** House colour chip next to the name (the name carries the meaning). */
export function HouseName({ name, colour }: { name: string; colour: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className="size-3 shrink-0 rounded-[4px] shadow-[0_0_0_1px_var(--ink)]" style={{ background: colour }} />
      {name}
    </span>
  );
}
