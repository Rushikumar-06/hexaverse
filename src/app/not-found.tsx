import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <h1 className="display text-6xl">Page not found</h1>
      <p className="mt-2 max-w-[60ch] text-base text-muted-foreground">
        This link may be wrong, or the event is not published. Start from the branch list to find your event.
      </p>
      <Link href="/" className="mt-5 press inline-flex h-12 items-center rounded-full bg-primary px-6 text-base font-bold text-primary-foreground shadow-md hover:bg-azure-700">
        All branches
      </Link>
    </main>
  );
}
