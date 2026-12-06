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
        <section className="surface p-6 md:p-7">
          <h3 className="display mb-4 text-3xl">Participation guidelines</h3>
          <Prose text={ev.guidelines} />
        </section>
      )}
      {ev.rules && (
        <section className="mt-4 surface p-6 md:p-7">
          <h3 className="display mb-4 text-3xl">Event rules</h3>
          <Prose text={ev.rules} />
        </section>
      )}
    </>
  );
}
