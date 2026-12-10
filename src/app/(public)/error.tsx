'use client';
import { RotateCw } from 'lucide-react';
import { GoldButton } from '@/components/fest/Poster';

export default function PublicError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="relative isolate flex flex-1 items-center overflow-hidden">
      <span aria-hidden className="poster-athletes absolute inset-0 -z-10 opacity-15 [mask-image:linear-gradient(to_left,#000,transparent_75%)]" />
      <div className="mx-auto w-full max-w-6xl px-4 py-16 md:px-6 md:py-24">
        <p aria-hidden className="display text-[clamp(4.5rem,16vw,10rem)] leading-[0.85] text-gold">Something broke</p>
        <h1 className="display mt-4 text-[clamp(2.25rem,6vw,4rem)]">This page didn&apos;t load</h1>
        <p className="mt-4 max-w-[52ch] text-lg text-muted">Something went wrong on our side. Your connection may also have dropped. Try again in a moment.</p>
        <GoldButton onClick={() => reset()} className="mt-8"><RotateCw aria-hidden /> Try again</GoldButton>
      </div>
    </main>
  );
}
