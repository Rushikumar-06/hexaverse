import Link from 'next/link';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export type BranchRow = { _id: unknown; name: string; slug: string; admins: number; activeAdmins: number; events: number };

export function BranchTable({ rows }: { rows: BranchRow[] }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-navy-100/60 hover:bg-navy-100/60">
            <TableHead className="px-4">Branch</TableHead>
            <TableHead className="hidden md:table-cell">Public link</TableHead>
            <TableHead className="text-right">Admins</TableHead>
            <TableHead className="pr-4 text-right">Events</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((b) => (
            <TableRow key={String(b._id)} className="hover:bg-azure-100/40">
              <TableCell className="px-4 py-3 font-semibold">
                <Link href={`/super-admin/branches/${b._id}`} className="text-primary underline-offset-4 hover:underline">{b.name}</Link>
              </TableCell>
              <TableCell className="hidden md:table-cell"><Link href={`/branches/${b.slug}`} className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">/branches/{b.slug}</Link></TableCell>
              <TableCell className="text-right">
                {b.activeAdmins === 0 ? <span className="font-semibold text-violet-600">None</span> : b.activeAdmins}
                {b.admins > b.activeAdmins && <span className="text-muted-foreground"> (+{b.admins - b.activeAdmins} off)</span>}
              </TableCell>
              <TableCell className="pr-4 text-right">{b.events}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
