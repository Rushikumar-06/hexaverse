import { notFound } from 'next/navigation';
import { getPublicEvent, getPublicSport } from '@/services/public';

// Checked above the loading skeleton so an unknown sport is a real 404, not a streamed 200.
export default async function SportLayout({ params, children }: LayoutProps<'/branches/[branchSlug]/[eventSlug]/sports/[sportSlug]'>) {
  const { branchSlug, eventSlug, sportSlug } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev || !(await getPublicSport(ev, sportSlug))) notFound();
  return children;
}
