'use client';

export default function PublicError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <h1 className="display text-6xl">This page didn&apos;t load</h1>
      <p className="mt-2 max-w-[60ch] text-base text-muted-foreground">Something went wrong on our side. Your connection may also have dropped. Try again in a moment.</p>
      <button type="button" onClick={() => reset()} className="press mt-5 h-12 border-[3px] border-ink bg-ink px-6 text-base font-bold text-paper shadow-[4px_4px_0_var(--accent)] hover:bg-accent hover:text-ink">
        Try again
      </button>
    </main>
  );
}
