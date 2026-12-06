import Image from 'next/image';
import Link from 'next/link';
import logo from '../../../public/brand/hexaverse-logo.png';
import mark from '../../../public/brand/hexaverse-mark.png';

// Rendered per request; the data reads underneath are cached and purged on every admin write (lib/invalidate.ts).
export const dynamic = 'force-dynamic';

export default function PublicLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/10 bg-navy-950/95 text-white backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-6">
          <Link href="/" className="group flex items-center gap-3">
            <Image src={mark} alt="" priority sizes="48px" className="h-11 w-auto drop-shadow-[0_0_10px_rgb(56_198_255/0.25)] transition-transform duration-500 ease-out group-hover:scale-110 group-hover:-rotate-6" />
            <span className="leading-none">
              <span className="display block text-2xl tracking-wide">Hexaverse</span>
              <span className="kicker block text-[0.6875rem] text-muted-on-navy">NIAT Sports Fest</span>
            </span>
          </Link>
          <Link href="/branches" className="hidden h-11 items-center text-sm font-semibold text-muted-on-navy hover:text-white sm:inline-flex">
            <span className="draw pb-0.5">All branches</span>
          </Link>
        </div>
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
      <footer className="field pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-12 md:flex-row md:items-end md:justify-between md:px-6">
          <Image src={logo} alt="Hexaverse, NIAT Sports Fest" sizes="160px" className="-my-6 h-40 w-auto self-start" />
          <p className="max-w-[44ch] text-sm text-muted-on-navy md:text-right">
            Results and standings update when you refresh the page.
          </p>
        </div>
      </footer>
    </>
  );
}
