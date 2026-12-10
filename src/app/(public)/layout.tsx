import Image from 'next/image';
import mark from '../../../public/brand/hexaverse-mark.png';
import Link from 'next/link';
import { ViewTransition } from 'react';

// Rendered per request; the data reads underneath are cached and purged on every admin write (lib/invalidate.ts).
export const dynamic = 'force-dynamic';

export default function PublicLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-paper/20 bg-ink text-paper">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <Link href="/" className="group flex items-center gap-2 md:gap-3">
            <Image src={mark} alt="" sizes="40px" className="h-10 w-auto shrink-0" />
            <span className="leading-none">
              <span className="display block text-2xl italic">Hexavers</span>
              <span className="mt-1 block text-[0.65rem] tracking-widest whitespace-nowrap text-paper/70 uppercase">NIAT Sports Fest</span>
            </span>
          </Link>
          <nav aria-label="Festival" className="flex items-center">
            <Link href="/branches" className="press inline-flex h-11 text-sm font-semibold items-center border border-paper/35 px-3 whitespace-nowrap text-paper hover:border-accent hover:text-accent">
              All branches
            </Link>
          </nav>
        </div>
      </header>
      <div className="flex flex-1 flex-col"><ViewTransition>{children}</ViewTransition></div>
      <footer className="border-t-[3px] border-ink bg-ink pb-[calc(5rem+env(safe-area-inset-bottom))] text-paper md:pb-0">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:px-6">
          <div>
            <p className="kicker text-paper/60">The fest desk</p>
            <p className="mt-3 max-w-[44ch] text-sm leading-relaxed text-paper/80">
              Fixtures, results and house standings for every NIAT branch. Results and standings update when you refresh the page.
            </p>
          </div>
          <nav aria-label="Festival index" className="flex flex-wrap gap-x-8 gap-y-3 md:justify-end md:content-start">
            <Link href="/branches" className="kicker text-paper/80 hover:text-paper">All branches</Link>
          </nav>
        </div>
        <div className="overflow-hidden border-t border-paper/20">
          <p aria-hidden className="display italic mx-auto max-w-6xl px-4 pt-4 text-[clamp(3rem,12vw,9rem)] whitespace-nowrap text-transparent md:px-6" style={{ WebkitTextStroke: '2px rgb(250 247 240 / 0.35)' }}>
            Hexavers
          </p>
        </div>
      </footer>
    </>
  );
}
