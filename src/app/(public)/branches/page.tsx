import type { Metadata } from 'next';
import { BranchList } from '@/components/public/BranchList';
import { listPublicBranches } from '@/services/public';

export const metadata: Metadata = { title: 'Branches' };

export default async function BranchesPage() {
  const branches = await listPublicBranches();
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 md:px-6 md:py-14">
      <p className="kicker text-ink">Choose a campus</p>
      <h1 className="display mt-2 mb-8 border-b-[3px] border-ink pb-5 text-6xl md:text-7xl">Branches</h1>
      <BranchList branches={branches} />
    </main>
  );
}
