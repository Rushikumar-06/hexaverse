import { notFound } from 'next/navigation';
import { getPublicBranch } from '@/services/public';

// Checked here, above every loading skeleton, so a missing branch is a real 404 (a skeleton starts the response as 200).
export default async function BranchLayout({ params, children }: LayoutProps<'/branches/[branchSlug]'>) {
  if (!(await getPublicBranch((await params).branchSlug))) notFound();
  return children;
}
