'use client';

export default function PublicError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <h1 className="display text-6xl">This page didn&apos;t load</h1>
      <p className="mt-2 max-w-[60ch] text-base text-muted-foreground">Something went wrong on our side. Your connection may also have dropped. Try again in a moment.</p>
      <button type="button" onClick={() => retry()} className="mt-5 press h-12 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground shadow-md hover:bg-azure-700">
        Try again
      </button>
    </main>
  );
}
