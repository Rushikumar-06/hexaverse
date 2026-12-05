import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Empty, PageTitle, Prose } from '@/components/public/bits';
import { formatKolkata } from '@/lib/time';
import { getPublicEvent, listPublicAnnouncements } from '@/services/public';

export const metadata: Metadata = { title: 'Announcements' };

export default async function AnnouncementsPage({ params }: PageProps<'/branches/[branchSlug]/[eventSlug]/announcements'>) {
  const { branchSlug, eventSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev) notFound();
  const list = await listPublicAnnouncements(ev);
  return (
    <>
      <PageTitle>Announcements</PageTitle>
      {!list.length && <Empty title="No announcements yet">News from the event team appears here.</Empty>}
      <ul className="grid gap-3">
        {list.map((a) => (
          <li key={String(a._id)} className="rounded-xl border border-border bg-white p-5">
            <h3 className="text-xl font-bold text-balance">{a.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Posted {formatKolkata(a.createdAt)}
              {a.updatedAt.getTime() - a.createdAt.getTime() > 60_000 && ` · updated ${formatKolkata(a.updatedAt)}`}
            </p>
            <div className="mt-3"><Prose text={a.message} /></div>
          </li>
        ))}
      </ul>
    </>
  );
}
