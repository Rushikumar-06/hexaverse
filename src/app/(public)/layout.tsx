import Image from 'next/image';
import mark from '../../../public/brand/hexaverse-mark.png';
import Link from 'next/link';
import { ViewTransition } from 'react';
import { BRAND } from '@/components/fest/brand';

// Rendered per request; the data reads underneath are cached and purged on every admin write (lib/invalidate.ts).
export const dynamic = 'force-dynamic';

export default function PublicLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/8 bg-ground/90 backdrop-blur-md" style={{ viewTransitionName: 'site-header' }}>
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-6">
          <Link href="/" className="group flex items-center gap-2.5">
            <Image src={mark} alt="" sizes="40px" className="h-10 w-auto shrink-0 transition-transform duration-300 group-hover:-rotate-6" />
            <span className="leading-none">
              <span className="display block text-2xl tracking-wide">{BRAND.name}</span>
              <span className="mt-0.5 block text-[0.65rem] font-bold tracking-[0.2em] whitespace-nowrap text-gold uppercase">{BRAND.tagline}</span>
            </span>
          </Link>
          <nav aria-label="Festival" className="flex items-center">
            <Link href="/branches" className="tap inline-flex h-11 items-center rounded-full bg-raised px-4 text-sm font-bold whitespace-nowrap hover:bg-gold hover:text-on-gold">
              All branches
            </Link>
          </nav>
        </div>
      </header>
      <div className="flex flex-1 flex-col"><ViewTransition>{children}</ViewTransition></div>
      <footer className="border-t border-white/8 bg-surface pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:px-6">
          <div className="flex items-start gap-4">
            <Image src={mark} alt="" sizes="56px" className="h-14 w-auto shrink-0" />
            <div>
              <p className="display text-3xl">{BRAND.name} <span className="text-gold">{BRAND.tagline}</span></p>
              <p className="mt-2 max-w-[44ch] text-sm leading-relaxed text-muted">
                Fixtures, results and house standings for every NIAT branch. Results and standings update when you refresh the page.
              </p>
            </div>
          </div>
          <nav aria-label="Festival index" className="flex flex-wrap gap-x-8 gap-y-3 md:justify-end md:content-start">
            <Link href="/branches" className="text-sm font-bold tracking-[0.14em] text-white uppercase hover:text-gold">All branches</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}
