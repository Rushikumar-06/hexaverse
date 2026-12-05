import type { Metadata } from 'next';
import { BranchList } from '@/components/public/BranchList';
import { listPublicBranches } from '@/services/public';

export const metadata: Metadata = { title: 'Branches' };

export default async function BranchesPage() {
  const branches = await listPublicBranches();
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
      <h1 className="mb-4 text-3xl font-extrabold tracking-tight">Branches</h1>
      <BranchList branches={branches} />
    </main>
  );
}
