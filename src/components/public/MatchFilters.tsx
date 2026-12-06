import Link from 'next/link';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import type { getPublicLookups, parseMatchFilters } from '@/services/public';
import { formatDay, nextDay } from '@/lib/time';

type Lookups = Awaited<ReturnType<typeof getPublicLookups>>;
type Filters = Omit<ReturnType<typeof parseMatchFilters>, 'page'>;

const STATUSES = [['upcoming', 'Upcoming'], ['ongoing', 'Live'], ['completed', 'Final'], ['postponed', 'Postponed'], ['cancelled', 'Cancelled']];

function Field({ label, name, value, options }: { label: string; name: string; value?: string; options: [string, string][] }) {
  return (
    <label className="grid gap-1 text-sm font-semibold">
      {label}
      <select
        name={name}
        defaultValue={value ?? ''}
        className="h-11 w-full rounded-lg border border-input bg-white px-3 transition-colors hover:border-azure-600 text-base font-normal text-foreground"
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
  const sportName = new Map(lookups.sports.map((s) => [String(s._id), s.name]));
  const catName = new Map(lookups.categories.map((c) => [String(c._id), c.name]));
  const active = Object.values(filters).some(Boolean);
  return (
    <details open={active || undefined} className="group surface overflow-hidden">
      <summary className="flex h-12 cursor-pointer list-none items-center gap-2 px-4 text-base font-bold [&::-webkit-details-marker]:hidden">
        <SlidersHorizontal aria-hidden className="size-4" />
        Filter matches
        {active && <span className="rounded-full bg-azure-100 px-2 text-sm text-azure-700">{Object.values(filters).filter(Boolean).length} on</span>}
        <ChevronDown aria-hidden className="ml-auto size-5 transition-transform duration-150 group-open:rotate-180" />
      </summary>
      <form method="get" action={action} className="border-t border-border p-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          <Field label="Sport" name="sport" value={filters.sport} options={lookups.sports.map((s) => [String(s._id), s.name])} />
          <Field
            label="Category"
            name="category"
            value={filters.category}
            options={lookups.categories.map((c) => [String(c._id), `${sportName.get(String(c.sportId)) ?? ''} – ${c.name}`])}
          />
          <Field
            label="Round"
            name="round"
            value={filters.round}
            options={lookups.rounds.map((r) => [
              String(r._id),
              [sportName.get(String(r.sportId)), catName.get(String(r.categoryId)), r.name].filter(Boolean).join(' – '),
            ])}
          />
          <Field label="House" name="house" value={filters.house} options={lookups.houses.map((h) => [String(h._id), h.name])} />
          <Field label="Status" name="status" value={filters.status} options={STATUSES as [string, string][]} />
          <Field label="Day" name="date" value={filters.date} options={days.map((d) => [d, formatDay(d)])} />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button type="submit" className="press h-12 rounded-full bg-primary px-6 text-base font-bold text-primary-foreground shadow-md hover:bg-azure-700">
            Show matches
          </button>
          {active && (
            <Link href={action} className="inline-flex h-11 items-center px-2 text-base font-semibold text-primary underline underline-offset-4">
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
