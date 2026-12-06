import Link from 'next/link';

/** Prev/next links that keep the current query (filters) and change only the page. */
export function Pager({ path, query, page, pageSize, total }: { path: string; query: Record<string, string | undefined>; page: number; pageSize: number; total: number }) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries({ ...query, page: p > 1 ? String(p) : undefined }).filter((e): e is [string, string] => !!e[1]));
    return q.size ? `${path}?${q}` : path;
  };
  const cls = 'press inline-flex h-11 items-center rounded-full border border-border bg-white px-5 text-base font-semibold shadow-sm hover:border-azure-600';
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-3">
      {page > 1 ? <Link href={href(page - 1)} className={cls}>Previous</Link> : <span />}
      <span className="text-base text-muted-foreground">Page {page} of {pages}</span>
      {page < pages ? <Link href={href(page + 1)} className={cls}>Next</Link> : <span />}
    </nav>
  );
}
