import Image from 'next/image';
import Link from 'next/link';
import logo from '../../../public/brand/hexaverse-logo.png';

// Uncached reads for now: every request shows committed data (caching lands in Task 25).
export const dynamic = 'force-dynamic';

export default function PublicLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <header className="bg-navy-950 text-white">
        <div className="mx-auto flex h-14 max-w-5xl items-center px-4">
          <Link href="/" className="flex items-center gap-2.5 text-base font-bold">
            <Image src={logo} alt="" width={54} height={36} priority className="h-9 w-auto" />
            Hexaverse 3.0
          </Link>
        </div>
      </header>
      <div className="flex flex-1 flex-col">{children}</div>
      <footer className="border-t border-border bg-white pb-[calc(5rem+env(safe-area-inset-bottom))] md:pb-0">
        <p className="mx-auto max-w-5xl px-4 py-5 text-sm text-muted-foreground">
          Hexaverse 3.0 — NIAT Sports Fest. Scores and standings update when you refresh the page.
        </p>
      </footer>
    </>
  );
}
