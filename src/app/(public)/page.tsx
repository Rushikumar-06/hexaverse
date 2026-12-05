import { BranchList } from '@/components/public/BranchList';
import { listPublicBranches } from '@/services/public';

export default async function HomePage() {
  const branches = await listPublicBranches();
  return (
    <main className="flex-1">
      <section className="bg-navy-950 text-white">
        <div className="mx-auto max-w-5xl px-4 pt-4 pb-8">
          <h1 className="text-3xl font-extrabold tracking-tight text-balance md:text-4xl">NIAT Sports Fest</h1>
          <p className="mt-2 max-w-[60ch] text-lg text-muted-on-navy">Match times, scores and house standings for every branch. Pick your branch.</p>
        </div>
      </section>
      <div className="mx-auto w-full max-w-5xl px-4 py-6">
        <h2 className="mb-4 text-2xl font-extrabold tracking-tight">Branches</h2>
        <BranchList branches={branches} />
      </div>
    </main>
  );
}
