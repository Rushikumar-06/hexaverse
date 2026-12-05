import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Empty, PageTitle, Prose } from '@/components/public/bits';
import { getPublicEvent } from '@/services/public';

export const metadata: Metadata = { title: 'Guidelines' };

export default async function GuidelinesPage({ params }: PageProps<'/branches/[branchSlug]/[eventSlug]/guidelines'>) {
  const { branchSlug, eventSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev) notFound();
  return (
    <>
      <PageTitle>Guidelines</PageTitle>
      {!ev.rules && !ev.guidelines && <Empty title="No guidelines yet">The event team has not posted rules or guidelines.</Empty>}
      {ev.guidelines && (
        <section className="rounded-xl border border-border bg-white p-5">
          <h3 className="mb-3 text-xl font-bold">Participation guidelines</h3>
          <Prose text={ev.guidelines} />
        </section>
      )}
      {ev.rules && (
        <section className="mt-4 rounded-xl border border-border bg-white p-5">
          <h3 className="mb-3 text-xl font-bold">Event rules</h3>
          <Prose text={ev.rules} />
        </section>
      )}
    </>
  );
}
