import { cn } from 'cn';

const STATUS: Record<string, { label: string; className: string }> = {
  upcoming: { label: 'Upcoming', className: 'bg-(--status-upcoming-bg) text-(--status-upcoming-fg)' },
  ongoing: { label: 'Ongoing', className: 'bg-(--status-ongoing-bg) text-(--status-ongoing-fg)' },
  completed: { label: 'Completed', className: 'bg-(--status-completed-bg) text-(--status-completed-fg)' },
  postponed: { label: 'Postponed', className: 'border border-dashed border-input text-(--status-postponed-fg)' },
  cancelled: { label: 'Cancelled', className: 'border border-input text-(--status-cancelled-fg) line-through' },
};

/** Match or event status: always a text label, colour only reinforces it. */
export function StatusBadge({ status }: { status: string }) {
  const s = STATUS[status] ?? STATUS.upcoming;
  return <span className={cn('inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold whitespace-nowrap', s.className)}>{s.label}</span>;
}

export function Visibility({ state }: { state: string }) {
  return state === 'published'
    ? <span className="inline-flex h-6 items-center rounded-full bg-azure-100 px-2.5 text-xs font-semibold text-azure-700">Published</span>
    : <span className="inline-flex h-6 items-center rounded-full border border-dashed border-input px-2.5 text-xs font-semibold text-muted-foreground">Draft</span>;
}

/** House colour chip next to the name (the name carries the meaning). */
export function HouseName({ name, colour }: { name: string; colour: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className="size-3 shrink-0 rounded-full ring-1 ring-navy-900/20" style={{ background: colour }} />
      {name}
    </span>
  );
}
