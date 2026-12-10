import Link from 'next/link';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import type { getPublicLookups, parseMatchFilters } from '@/services/public';
import { formatDay, nextDay } from '@/lib/time';
import { CATEGORIES, ROUNDS } from '@/lib/utils';
import { Chip } from '@/components/fest/Poster';
import { SportIcon } from '@/components/fest/SportIcon';

type Lookups = Awaited<ReturnType<typeof getPublicLookups>>;
type Filters = Omit<ReturnType<typeof parseMatchFilters>, 'page'>;

const STATUSES = [['upcoming', 'Upcoming'], ['ongoing', 'Live'], ['completed', 'Done'], ['postponed', 'Postponed'], ['cancelled', 'Cancelled']];

function Field({ label, name, value, options }: { label: string; name: string; value?: string; options: [string, string][] }) {
  return (
    <label className="grid min-w-0 gap-1.5 text-sm font-bold">
      <span className="text-sm font-semibold">{label}</span>
      <select
        name={name}
        defaultValue={value ?? ''}
        className="h-11 w-full min-w-0 rounded-md border border-white/15 bg-raised px-3 text-base font-normal text-white transition-colors hover:border-white/30"
      >
        <option value="">All</option>
        {options.map(([v, l]) => (
          <option key={v} value={v}>{l}</option>
        ))}
      </select>
    </label>
  );
}

/** Link to the matches list with `sport` set (or cleared), keeping the other active filters. */
function sportHref(action: string, filters: Filters, sport?: string) {
  const q = new URLSearchParams(Object.entries({ ...filters, sport }).filter((e): e is [string, string] => !!e[1]));
  return q.size ? `${action}?${q}` : action;
}

/**
 * Sport chips, then a plain GET form for the rest: filters live in the URL, so they work without JavaScript
 * and links share them.
 */
export function MatchFilters({ lookups, filters, days, action }: { lookups: Lookups; filters: Filters; days: string[]; action: string }) {
  const { sport, ...rest } = filters;
  const active = Object.values(rest).some(Boolean);
  return (
    <div className="grid gap-4">
      <nav aria-label="Sports" className="-mx-4 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0">
        <ul className="flex gap-2">
          <li><Chip href={sportHref(action, filters)} active={!sport}>All sports</Chip></li>
          {lookups.sports.map((s) => (
            <li key={String(s._id)}>
              <Chip href={sportHref(action, filters, String(s._id))} active={sport === String(s._id)} icon={<SportIcon name={s.name} />}>{s.name}</Chip>
            </li>
          ))}
        </ul>
      </nav>
      <details open={active || undefined} className="group overflow-hidden rounded-lg bg-surface ring-1 ring-white/6">
        <summary className="flex h-12 cursor-pointer list-none items-center gap-2 px-4 text-base font-bold [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal aria-hidden className="size-4 text-gold" />
          <span className="text-base font-bold">Filter matches</span>
          {active && <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-extrabold text-on-gold">{Object.values(rest).filter(Boolean).length} on</span>}
          <ChevronDown aria-hidden className="ml-auto size-5 transition-transform duration-150 group-open:rotate-180" />
        </summary>
        <form method="get" action={action} className="border-t border-white/8 p-4">
          {sport && <input type="hidden" name="sport" value={sport} />}
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <Field label="Category" name="category" value={filters.category} options={Object.entries(CATEGORIES)} />
            <Field label="Round" name="round" value={filters.round} options={Object.entries(ROUNDS)} />
            <Field label="House" name="house" value={filters.house} options={lookups.houses.map((h) => [String(h._id), h.name])} />
            <Field label="Status" name="status" value={filters.status} options={STATUSES as [string, string][]} />
            <Field label="Day" name="date" value={filters.date} options={days.map((d) => [d, formatDay(d)])} />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="submit" className="tap h-12 rounded-full bg-gold px-6 text-base font-extrabold text-on-gold hover:bg-[#ffd25e]">
              Show matches
            </button>
            {(active || sport) && (
              <Link href={action} className="inline-flex h-11 items-center px-2 text-base font-bold text-white underline decoration-gold decoration-2 underline-offset-4">
                Clear filters
              </Link>
            )}
          </div>
        </form>
      </details>
    </div>
  );
}

/** Every calendar day of an event, start to end inclusive. */
export function eventDays(start: string, end: string): string[] {
  const days: string[] = [];
  for (let d = start; d <= end && days.length < 366; d = nextDay(d)) days.push(d);
  return days;
}
