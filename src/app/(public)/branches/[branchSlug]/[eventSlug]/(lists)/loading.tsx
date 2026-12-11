export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="pt-4 flex w-full animate-pulse flex-col gap-4">
      <div className="h-10 w-1/3 rounded-xl bg-raised" />
      <div className="h-32 rounded-xl bg-raised" />
      <div className="h-32 rounded-xl bg-raised" />
    </div>
  );
}
