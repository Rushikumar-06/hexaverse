import Image from 'next/image';
import { ArrowDown } from 'lucide-react';
import { BranchList } from '@/components/public/BranchList';
import { listPublicBranches } from '@/services/public';
import logo from '../../../public/brand/hexaverse-logo.png';

export default async function HomePage() {
  const branches = await listPublicBranches();
  const live = branches.reduce((n, b) => n + b.liveEvents, 0);
  return (
    <main className="flex-1">
      <section className="field">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pt-12 pb-16 md:min-h-[calc(88svh-4rem)] md:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] md:px-6 md:py-20">
          <div className="enter">
            <p className="kicker flex items-center gap-2 text-live-300">
              {live > 0 ? (
                <>
                  <span className="live-dot" aria-hidden />
                  {live === 1 ? '1 event live now' : `${live} events live now`}
                </>
              ) : (
                'House vs house · every branch'
              )}
            </p>
            <h1 className="display mt-5 text-[clamp(3.5rem,11vw,8.5rem)] text-balance">
              NIAT <span className="text-live-300">Sports</span> Fest
            </h1>
            <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-muted-on-navy md:text-xl">
              Match times, live scores and the house leaderboard for every NIAT branch, on one page that keeps up with the fest.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
              <a href="#branches" className="press inline-flex h-13 items-center gap-2.5 rounded-full bg-white px-7 text-base font-bold text-navy-950 shadow-[0_10px_30px_-10px_rgb(106_168_255/0.7)] hover:bg-live-100">
                Find your branch
                <ArrowDown aria-hidden className="size-4" />
              </a>
              <dl className="flex gap-8">
                <div>
                  <dt className="kicker text-[0.6875rem] text-muted-on-navy">Branches</dt>
                  <dd className="display text-4xl">{branches.length}</dd>
                </div>
                <div>
                  <dt className="kicker text-[0.6875rem] text-muted-on-navy">Live events</dt>
                  <dd className="display text-4xl text-live-300">{live}</dd>
                </div>
              </dl>
            </div>
          </div>
          <div aria-hidden className="relative mx-auto hidden aspect-square w-full max-w-md md:block">
            <span className="orbit" />
            <span className="orbit orbit-2" />
            <div className="absolute inset-[22%] rounded-full bg-[radial-gradient(circle,rgb(22_82_240/0.45),transparent_70%)] blur-3xl" />
            <Image src={logo} alt="" priority sizes="(min-width: 768px) 420px, 0px" className="crest absolute inset-0 m-auto h-auto w-[88%]" />
          </div>
        </div>
      </section>

      <section id="branches" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-16 md:px-6 md:py-24">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="kicker text-azure-600">Choose a campus</p>
            <h2 className="display mt-2 text-5xl md:text-6xl">Branches</h2>
          </div>
          <p className="max-w-[40ch] text-base text-muted-foreground">Each branch runs its own events, houses and leaderboard.</p>
        </div>
        <BranchList branches={branches} />
      </section>
    </main>
  );
}
