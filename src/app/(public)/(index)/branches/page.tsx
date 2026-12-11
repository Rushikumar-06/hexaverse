import type { Metadata } from 'next';
import Link from 'next/link';
import { Search, X } from 'lucide-react';
import { chipClass, PosterHero } from '@/components/fest/Poster';
import { BranchList } from '@/components/public/BranchList';
import { Empty } from '@/components/public/bits';
import { listPublicBranches } from '@/services/public';

export const metadata: Metadata = { title: 'Branches' };

export default async function BranchesPage({ searchParams }: PageProps<'/branches'>) {
  const branches = await listPublicBranches();
  const { q } = await searchParams;
  const query = (typeof q === 'string' ? q : '').trim().slice(0, 100);
  const search = query.toLocaleLowerCase('en-IN');
  const matching = branches.filter((branch) => branch.name.toLocaleLowerCase('en-IN').includes(search));
  const live = matching.filter((branch) => branch.liveEvents > 0);
  const others = matching.filter((branch) => branch.liveEvents === 0);

  return (
    <main className="flex-1">
      <PosterHero compact lines={[<span key="title">All <span className="text-gold">branches</span></span>]} sub="Choose your campus to see its sports fest events." />
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 pt-3 pb-12 md:px-6 md:pt-5">
        {branches.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-white/10 pb-5">
            <form key={query} action="/branches" role="search" aria-label="Find a campus" className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <label className="relative min-w-36 flex-1 sm:w-64">
                <span className="sr-only">Campus name</span>
                <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                <input type="search" name="q" defaultValue={query} maxLength={100} placeholder="Search campuses" className="h-11 w-full rounded-lg border border-white/15 bg-surface pr-3 pl-10 text-base placeholder:text-muted" />
              </label>
              <button className={chipClass(true)} type="submit">Search</button>
              {query && <Link href="/branches" aria-label="Clear campus search" className="tap grid size-11 shrink-0 place-items-center rounded-full bg-raised text-white hover:text-gold"><X aria-hidden className="size-5" /></Link>}
            </form>
            <p className="text-sm font-semibold text-muted">{matching.length} {matching.length === 1 ? 'campus' : 'campuses'}{query && ' found'}</p>
          </div>
        )}
        {live.length > 0 && (
          <section aria-labelledby="live-campuses">
            <h2 id="live-campuses" className="display mb-4 text-2xl md:text-3xl">Live at these campuses</h2>
            <BranchList branches={live} />
          </section>
        )}
        {others.length > 0 && (
          <section aria-labelledby="other-campuses">
            <h2 id="other-campuses" className="display mb-4 text-2xl md:text-3xl">{live.length ? 'More campuses' : 'Campuses'}</h2>
            <BranchList branches={others} />
          </section>
        )}
        {matching.length === 0 && (branches.length
          ? <Empty title="No campuses found"><p>Try a different campus name.</p><Link href="/branches" className={`${chipClass(false)} mt-4`}>Show all campuses</Link></Empty>
          : <BranchList branches={branches} />)}
      </div>
    </main>
  );
}
