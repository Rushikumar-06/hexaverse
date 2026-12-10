import Link from 'next/link';
import { CalendarDays, ExternalLink, TriangleAlert, Users } from 'lucide-react';

export type BranchRow = { _id: unknown; name: string; slug: string; admins: number; activeAdmins: number; events: number };

/** Branches as cards: the name opens the branch, with its two common next steps beside it. */
export function BranchTable({ rows }: { rows: BranchRow[] }) {
  return (
    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {rows.map((b) => {
        const id = String(b._id);
        const unstaffed = b.activeAdmins === 0;
        return (
          <li key={id} className={`flex flex-col overflow-hidden rounded-lg bg-surface ring-1 transition-shadow duration-300 hover:ring-gold/50 ${unstaffed ? 'ring-danger/40' : 'ring-white/8'}`}>
            <Link href={`/super-admin/branches/${id}`} className="group flex items-center gap-4 p-5">
              <span aria-hidden className="display flex size-12 shrink-0 items-center justify-center rounded-xl bg-raised text-2xl text-gold transition-transform duration-300 group-hover:-rotate-6">{b.name.charAt(0)}</span>
              <span className="min-w-0">
                <span className="block truncate text-lg font-bold underline-offset-4 group-hover:underline">{b.name}</span>
                <span className="block truncate text-sm text-muted">/branches/{b.slug}</span>
              </span>
            </Link>
            <dl className="grid grid-cols-2 gap-px border-y border-white/8 bg-white/8">
              <div className="bg-surface px-5 py-3">
                <dt className="kicker flex items-center gap-1.5 text-[0.625rem] text-muted"><Users aria-hidden className="size-3.5" />Admins</dt>
                <dd className={`display mt-1 text-3xl ${unstaffed ? 'text-danger' : ''}`}>
                  {unstaffed ? <span className="inline-flex items-center gap-1.5"><TriangleAlert aria-hidden className="size-5" />None</span> : b.activeAdmins}
                  {b.admins > b.activeAdmins && <span className="ml-1 font-sans text-xs font-semibold tracking-normal text-muted normal-case">+{b.admins - b.activeAdmins} off</span>}
                </dd>
              </div>
              <div className="bg-surface px-5 py-3">
                <dt className="kicker flex items-center gap-1.5 text-[0.625rem] text-muted"><CalendarDays aria-hidden className="size-3.5" />Events</dt>
                <dd className="display mt-1 text-3xl">{b.events}</dd>
              </div>
            </dl>
            <div className="mt-auto flex items-center justify-between gap-2 px-3 py-2 text-sm font-semibold">
              {unstaffed ? (
                <Link href={`/super-admin/admins?branch=${id}`} className="inline-flex min-h-11 items-center rounded-full px-3 text-danger hover:bg-danger/10">Assign an admin</Link>
              ) : (
                <Link href={`/super-admin/branches/${id}/events`} className="tap inline-flex min-h-11 items-center rounded-full bg-gold px-4 font-extrabold text-on-gold hover:bg-[#ffd25e]">Open events</Link>
              )}
              <a href={`/branches/${b.slug}`} target="_blank" className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-muted hover:bg-raised hover:text-white">
                Public page<ExternalLink aria-hidden className="size-3.5" /><span className="sr-only"> for {b.name} (opens in a new tab)</span>
              </a>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
