import { notFound } from 'next/navigation';
import { getPublicEvent, getPublicHouse } from '@/services/public';

// Checked above the loading skeleton so an unknown house is a real 404, not a streamed 200.
export default async function HouseLayout({ params, children }: LayoutProps<'/branches/[branchSlug]/[eventSlug]/houses/[houseSlug]'>) {
  const { branchSlug, eventSlug, houseSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev || !(await getPublicHouse(ev, houseSlug))) notFound();
  return children;
}
