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
      <section className="border-b-[3px] border-ink">
        <div className="mx-auto max-w-6xl px-4 pt-8 pb-8 md:px-6 md:pt-10 md:pb-10">
          <div className="enter max-w-4xl">
            <p className="kicker flex items-center gap-2 text-ink">
              <span aria-hidden className="inline-block size-2.5 bg-accent" />
              01 / The fest
              {live > 0 && (
                <span className="stamp ml-2 bg-accent text-ink">
                  <span className="live-dot" aria-hidden />
                  {live === 1 ? '1 live' : `${live} live`}
                </span>
              )}
            </p>
            <h1 className="display mt-5 text-[clamp(3.5rem,12vw,10rem)] leading-[0.95] text-balance">
              NIAT
              <br />
              <span className="bg-ink px-3 text-paper">Sports</span>
              <br />
              Fest
            </h1>
            <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-ink-soft">
              Fixtures, results and the house leaderboard for every NIAT branch, on one page that keeps up with the fest.
            </p>
            <div className="mt-6 flex flex-wrap items-stretch gap-x-5 gap-y-3 md:gap-x-8">
              <a href="#branches" className="press inline-flex h-11 items-center gap-2.5 border-[3px] border-ink bg-accent px-5 text-sm font-bold text-ink md:h-12 md:px-6 md:text-base">
                Find your branch
                <ArrowDown aria-hidden className="size-4" />
              </a>
              <dl className="flex">
                <div className="border-l-[3px] border-ink pl-5">
                  <dt className="kicker text-ink-soft">Branches</dt>
                  <dd className="mono mt-1 text-4xl font-extrabold">{branches.length}</dd>
                </div>
                <div className="ml-8 border-l-[3px] border-ink pl-5 md:ml-10 md:pl-6">
                  <dt className="kicker text-ink-soft">Live events</dt>
                  <dd className="mono mt-1 text-4xl font-extrabold">{live}</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Live ticker (NEON steal, recoated): pauses on hover, static under reduced motion. Hidden when nothing is live. */}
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

      <section id="branches" className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-14 md:px-6 md:py-20">
        <Reveal>
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b-[3px] border-ink pb-5">
            <div>
              <p className="kicker text-ink"><span aria-hidden className="text-accent">02 / </span>Choose a campus</p>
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
