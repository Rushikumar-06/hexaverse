import type { Metadata } from 'next';
import { PosterHero } from '@/components/fest/Poster';
import { BranchList } from '@/components/public/BranchList';
import { listPublicBranches } from '@/services/public';

export const metadata: Metadata = { title: 'Branches' };

export default async function BranchesPage() {
  const branches = await listPublicBranches();
  return (
    <main className="flex-1">
      <PosterHero compact eyebrow="Choose a campus" lines={['All', <span key="g" className="text-gold">branches</span>]} art="athletes" />
      <div className="mx-auto w-full max-w-6xl px-4 py-10 md:px-6 md:py-14">
        <BranchList branches={branches} />
      </div>
    </main>
  );
}
