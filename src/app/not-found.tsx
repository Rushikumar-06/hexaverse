import { ArrowRight } from 'lucide-react';
import { GoldButton } from '@/components/fest/Poster';

export default function NotFound() {
  return (
    <main className="relative isolate flex flex-1 items-center overflow-hidden">
      <span aria-hidden className="poster-athletes absolute inset-0 -z-10 opacity-15 [mask-image:linear-gradient(to_left,#000,transparent_75%)]" />
      <div className="mx-auto w-full max-w-6xl px-4 py-16 md:px-6 md:py-24">
        <p aria-hidden className="display text-[clamp(7rem,28vw,16rem)] leading-[0.8] text-gold">404</p>
        <h1 className="display mt-4 text-[clamp(2.5rem,7vw,4.5rem)]">Page not found</h1>
        <p className="mt-4 max-w-[52ch] text-lg text-muted">
          This link may be wrong, or the event is not published. Start from the branch list to find your event.
        </p>
        <GoldButton href="/" className="mt-8">All branches <ArrowRight aria-hidden /></GoldButton>
      </div>
    </main>
  );
}
