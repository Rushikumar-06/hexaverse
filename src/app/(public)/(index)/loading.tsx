export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto max-w-6xl px-4 py-8 md:px-6 flex w-full animate-pulse flex-col gap-4">
      <div className="h-10 w-1/3 rounded-xl bg-raised" />
      <div className="h-32 rounded-xl bg-raised" />
      <div className="h-32 rounded-xl bg-raised" />
    </div>
  );
}
