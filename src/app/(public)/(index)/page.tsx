import Image from 'next/image';
import { ArrowDown } from 'lucide-react';
import mark from '../../../../public/brand/hexaverse-mark.png';
import { BRAND } from '@/components/fest/brand';
import { LiveDot, Rise } from '@/components/fest/motion';
import { GoldButton, PosterHero } from '@/components/fest/Poster';
import { BranchList } from '@/components/public/BranchList';
import { LazyScene } from '@/components/three/LazyScene';
import { listPublicBranches } from '@/services/public';

export default async function HomePage() {
  const branches = await listPublicBranches();
  const live = branches.reduce((n, b) => n + b.liveEvents, 0);
  return (
    <main className="flex-1">
      <PosterHero
        eyebrow={<>{BRAND.name} · {BRAND.tagline}</>}
        lines={['Every sport.', <span key="g" className="text-gold">One crown.</span>]}
        sub="Fixtures, results and house standings across every NIAT campus."
        actions={<GoldButton href="#branches">Find your branch <ArrowDown aria-hidden /></GoldButton>}
        art="athletes"
        decor={
          <LazyScene
            scene="crest"
            label={`${BRAND.name} crest`}
            className="pointer-events-auto size-[min(36vw,440px)]"
            fallback={<Image src={mark} alt="" priority sizes="440px" className="h-full w-full object-contain p-14 drop-shadow-[0_24px_48px_rgb(0_0_0/0.55)]" />}
          />
        }
      >
        <dl className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm">
          <div className="flex items-baseline gap-2"><dt className="sr-only">Branches</dt><dd className="font-display text-3xl">{branches.length}</dd><span className="font-bold tracking-[0.14em] text-muted uppercase">{branches.length === 1 ? 'branch' : 'branches'}</span></div>
          <div className="flex items-baseline gap-2">
            <dt className="sr-only">Live events</dt><dd className="font-display text-3xl text-gold">{live}</dd>
            <span className="inline-flex items-center gap-2 font-bold tracking-[0.14em] text-muted uppercase">{live > 0 && <LiveDot />}live {live === 1 ? 'event' : 'events'}</span>
          </div>
        </dl>
      </PosterHero>
      <section id="branches" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-12 md:px-6 md:py-20">
        <Rise className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h2 className="display text-[clamp(3rem,8vw,5.5rem)] leading-[0.9]">Pick your <span className="text-gold">branch</span></h2>
          <p className="max-w-[40ch] text-base text-muted">Each branch runs its own events, houses and leaderboard.</p>
        </Rise>
        <BranchList branches={branches} />
      </section>
    </main>
  );
}
