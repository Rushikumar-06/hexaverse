import Link from 'next/link';
import { CalendarDays, ExternalLink, TriangleAlert, Users } from 'lucide-react';

export type BranchRow = { _id: unknown; name: string; slug: string; admins: number; activeAdmins: number; events: number };

/** Branches as cards: the name opens the branch, with its two common next steps beside it. */
export function BranchTable({ rows }: { rows: BranchRow[] }) {
  return (
    <ul className="deal grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {rows.map((b) => {
        const id = String(b._id);
        const unstaffed = b.activeAdmins === 0;
        return (
          <li key={id} className={`surface flex flex-col overflow-hidden transition-shadow duration-300 hover:shadow-lg ${unstaffed ? 'border-destructive/40' : ''}`}>
            <Link href={`/super-admin/branches/${id}`} className="group flex items-center gap-4 p-5">
              <span aria-hidden className="display flex size-12 shrink-0 items-center justify-center border-[3px] border-ink bg-ink text-2xl text-paper transition-transform duration-300 group-hover:-rotate-6">{b.name.charAt(0)}</span>
              <span className="min-w-0">
                <span className="block truncate text-lg font-bold underline-offset-4 group-hover:underline">{b.name}</span>
                <span className="block truncate text-sm text-muted-foreground">/branches/{b.slug}</span>
              </span>
            </Link>
            <dl className="grid grid-cols-2 gap-px border-y border-border bg-border">
              <div className="bg-card px-5 py-3">
                <dt className="kicker flex items-center gap-1.5 text-[0.625rem] text-muted-foreground"><Users aria-hidden className="size-3.5" />Admins</dt>
                <dd className={`display mt-1 text-3xl ${unstaffed ? 'text-destructive' : ''}`}>
                  {unstaffed ? <span className="inline-flex items-center gap-1.5"><TriangleAlert aria-hidden className="size-5" />None</span> : b.activeAdmins}
                  {b.admins > b.activeAdmins && <span className="ml-1 font-sans text-xs font-semibold tracking-normal text-muted-foreground normal-case">+{b.admins - b.activeAdmins} off</span>}
                </dd>
              </div>
              <div className="bg-card px-5 py-3">
                <dt className="kicker flex items-center gap-1.5 text-[0.625rem] text-muted-foreground"><CalendarDays aria-hidden className="size-3.5" />Events</dt>
                <dd className="display mt-1 text-3xl">{b.events}</dd>
              </div>
            </dl>
            <div className="mt-auto flex items-center justify-between gap-2 px-3 py-2 text-sm font-semibold">
              {unstaffed ? (
                <Link href={`/super-admin/admins?branch=${id}`} className="inline-flex min-h-11 items-center px-2 text-destructive hover:bg-magenta-100">Assign an admin</Link>
              ) : (
                <Link href={`/super-admin/branches/${id}/events`} className="inline-flex min-h-11 items-center px-2 text-ink underline decoration-accent decoration-2 underline-offset-4 hover:bg-accent-tint">Open events</Link>
              )}
              <a href={`/branches/${b.slug}`} target="_blank" className="inline-flex min-h-11 items-center gap-1.5 px-2 text-muted-foreground hover:bg-paper-deep hover:text-ink">
                Public page<ExternalLink aria-hidden className="size-3.5" /><span className="sr-only"> for {b.name} (opens in a new tab)</span>
              </a>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
