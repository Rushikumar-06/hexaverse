import Link from 'next/link';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import type { getPublicLookups, parseMatchFilters } from '@/services/public';
import { formatDay, nextDay } from '@/lib/time';
import { CATEGORIES, ROUNDS } from '@/lib/utils';

type Lookups = Awaited<ReturnType<typeof getPublicLookups>>;
type Filters = Omit<ReturnType<typeof parseMatchFilters>, 'page'>;

const STATUSES = [['upcoming', 'Upcoming'], ['ongoing', 'Live'], ['completed', 'Final'], ['postponed', 'Postponed'], ['cancelled', 'Cancelled']];

function Field({ label, name, value, options }: { label: string; name: string; value?: string; options: [string, string][] }) {
  return (
    <label className="grid gap-1.5 text-sm font-bold">
      <span className="mono text-[0.6875rem] font-bold tracking-[0.2em] uppercase">{label}</span>
      <select
        name={name}
        defaultValue={value ?? ''}
        className="h-11 w-full border-2 border-ink bg-paper px-3 text-base font-normal text-foreground transition-colors hover:bg-paper-deep"
      >
        <option value="">All</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );
}

/** Plain GET form: filters live in the URL, so they work without JavaScript and links share them. */
export function MatchFilters({ lookups, filters, days, action }: { lookups: Lookups; filters: Filters; days: string[]; action: string }) {
  const active = Object.values(filters).some(Boolean);
  return (
    <details open={active || undefined} className="group surface overflow-hidden bg-paper">
      <summary className="flex h-12 cursor-pointer list-none items-center gap-2 px-4 text-base font-bold [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal aria-hidden className="size-4" />
        <span className="mono text-[0.75rem] font-bold tracking-[0.2em] uppercase">Filter matches</span>
        {active && <span className="stamp bg-accent text-ink">{Object.values(filters).filter(Boolean).length} on</span>}
        <ChevronDown aria-hidden className="ml-auto size-5 transition-transform duration-150 group-open:rotate-180" />
      </summary>
      <form method="get" action={action} className="border-t-[3px] border-ink p-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Field label="Sport" name="sport" value={filters.sport} options={lookups.sports.map((s) => [String(s._id), s.name])} />
          <Field label="Category" name="category" value={filters.category} options={Object.entries(CATEGORIES)} />
          <Field label="Round" name="round" value={filters.round} options={Object.entries(ROUNDS)} />
          <Field label="House" name="house" value={filters.house} options={lookups.houses.map((h) => [String(h._id), h.name])} />
          <Field label="Status" name="status" value={filters.status} options={STATUSES as [string, string][]} />
          <Field label="Day" name="date" value={filters.date} options={days.map((d) => [d, formatDay(d)])} />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button type="submit" className="press mono h-12 border-[3px] border-ink bg-ink px-6 text-sm font-bold tracking-[0.18em] text-paper uppercase">
            Show matches
          </button>
          {active && (
            <Link href={action} className="inline-flex h-11 items-center px-2 text-base font-semibold text-ink underline decoration-accent decoration-[3px] underline-offset-4">
              Clear filters
            </Link>
          )}
        </div>
      </form>
    </details>
  );
}

/** Every calendar day of an event, start to end inclusive. */
export function eventDays(start: string, end: string): string[] {
  const days: string[] = [];
  for (let d = start; d <= end && days.length < 366; d = nextDay(d)) days.push(d);
  return days;
}
