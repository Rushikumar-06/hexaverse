import { ArrowDown } from 'lucide-react';
import { BranchList } from '@/components/public/BranchList';
import { Reveal } from '@/components/public/Reveal';
import { listPublicBranches } from '@/services/public';

export default async function HomePage() {
  const branches = await listPublicBranches();
  const live = branches.reduce((n, b) => n + b.liveEvents, 0);
  const liveBranches = branches.filter((b) => b.liveEvents > 0);
  const tickerItems = liveBranches.map((b) => `${b.name} — ${b.liveEvents === 1 ? '1 event live' : `${b.liveEvents} events live`}`);
  return (
    <main className="flex-1">
      <section className="bg-ink text-paper">
        <div className="fest-hero">
          <div className="fest-athletes" aria-hidden />
          <div className="enter relative mx-auto w-full max-w-6xl px-4 pt-4 pb-5 md:px-6 md:py-16">
            <p className="kicker flex items-center gap-3 text-accent"><span aria-hidden className="h-px w-9 bg-current" /> NIAT Sports Fest</p>
            <h1 className="display mt-3 text-[clamp(2.85rem,10vw,8rem)] md:mt-6 italic">
              Hexavers
            </h1>
            <p className="mt-3 max-w-[34ch] md:mt-6 text-base text-paper/85 md:text-lg">Follow fixtures, results and house standings across NIAT campuses.</p>
            <a href="#branches" className="press mt-4 inline-flex md:mt-6 min-h-12 items-center gap-4 bg-accent px-5 font-bold text-ink">
              Find your branch <ArrowDown aria-hidden className="size-4" />
            </a>
          </div>
        </div>
        <div className="border-y border-paper/20">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-7 gap-y-2 px-5 py-3 text-sm md:px-6">
            <span>{branches.length} {branches.length === 1 ? 'branch' : 'branches'}</span>
            <span>{live} live events</span>
          </div>
        </div>
        {live > 0 && (
        <div className="ticker border-t-[3px] border-ink bg-ink py-2.5 text-paper" role="marquee" aria-label="Live now">
          <div className="ticker-track" aria-live="polite">
            {tickerItems.map((t) => (
              <span key={t} className="mono text-[0.72rem] font-bold tracking-[0.22em] uppercase">
                <span aria-hidden className="mr-10 inline-block size-2 bg-accent align-middle" />
                {t}
              </span>
            ))}
            <span aria-hidden="true" className="contents">
              {tickerItems.map((t) => (
                <span key={`dup-${t}`} className="mono text-[0.72rem] font-bold tracking-[0.22em] uppercase">
                  <span className="mr-10 inline-block size-2 bg-accent align-middle" />
                  {t}
                </span>
              ))}
            </span>
          </div>
        </div>
        )}
      </section>

      <section id="branches" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-8 md:px-6 md:py-20">
        <Reveal>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2 md:mb-8 md:gap-4 border-b-[3px] border-ink pb-5">
            <div>
              <h2 className="display mt-2 text-5xl md:text-7xl">Branches</h2>
            </div>
            <p className="max-w-[40ch] text-base text-ink-soft">Each branch runs its own events, houses and leaderboard.</p>
          </div>
        </Reveal>
        <Reveal delay={120}>
          <BranchList branches={branches} />
        </Reveal>
      </section>
    </main>
  );
}
