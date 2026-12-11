import { notFound } from 'next/navigation';
import { getPublicEvent, getPublicMatch } from '@/services/public';

// Checked above the loading skeleton so an unknown match is a real 404, not a streamed 200.
export default async function MatchLayout({ params, children }: LayoutProps<'/branches/[branchSlug]/[eventSlug]/matches/[matchId]'>) {
  const { branchSlug, eventSlug, matchId } = await params;
  const ev = await getPublicEvent(branchSlug, eventSlug);
  if (!ev || !(await getPublicMatch(ev, matchId))) notFound();
  return children;
}
