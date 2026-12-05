export default function Loading() {
  return (
    <div role="status" className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
      <span className="sr-only">Loading…</span>
      <div aria-hidden className="grid gap-3 md:grid-cols-2">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-32 rounded-xl border border-border bg-white motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}
