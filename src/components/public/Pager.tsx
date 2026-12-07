import Link from 'next/link';

/** Prev/next links that keep the current query (filters) and change only the page. */
export function Pager({ path, query, page, pageSize, total }: { path: string; query: Record<string, string | undefined>; page: number; pageSize: number; total: number }) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries({ ...query, page: p > 1 ? String(p) : undefined }).filter((e): e is [string, string] => !!e[1]));
    return q.size ? `${path}?${q}` : path;
  };
  const cls = 'press mono inline-flex h-11 items-center border-[3px] border-ink bg-paper px-5 text-[0.75rem] font-bold tracking-[0.18em] uppercase';
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-3">
      {page > 1 ? <Link href={href(page - 1)} className={cls}>← Prev</Link> : <span />}
      <span className="mono text-[0.75rem] font-bold tracking-[0.18em] text-ink-soft uppercase">Page {page} of {pages}</span>
      {page < pages ? <Link href={href(page + 1)} className={cls}>Next →</Link> : <span />}
    </nav>
  );
}
