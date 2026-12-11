'use client';

import { Select } from '@base-ui/react/select';
import { Check, ChevronDown } from 'lucide-react';
import { selectClass } from '../FormField';

export type BranchOption = { id: string; name: string };

export function BranchPicker({ id, name = 'branchId', placeholder = 'Choose a branch', branches, defaultBranch, describedBy, invalid }: {
  id: string;
  name?: string;
  placeholder?: string;
  branches: BranchOption[];
  defaultBranch?: string;
  describedBy?: string;
  invalid?: boolean;
}) {
  return (
    <Select.Root id={id} name={name} items={branches.map(({ id, name }) => ({ value: id, label: name }))} defaultValue={defaultBranch ?? null} required>
      <Select.Trigger aria-describedby={describedBy} aria-invalid={invalid} className={`${selectClass} flex min-w-0 items-center justify-between gap-2 text-left data-placeholder:text-muted`}>
        <Select.Value placeholder={placeholder} className="min-w-0 truncate" />
        <Select.Icon><ChevronDown aria-hidden className="size-4 shrink-0 text-gold" /></Select.Icon>
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner align="start" sideOffset={6} collisionPadding={12} alignItemWithTrigger={false} className="z-[60] w-(--anchor-width)">
          <Select.Popup className="rounded-md border border-white/15 bg-surface p-1.5 text-white shadow-lg outline-none">
            <Select.List className="max-h-[min(16rem,calc(var(--available-height)-0.875rem))] overflow-y-auto overscroll-contain">
              {branches.map((branch) => (
                <Select.Item key={branch.id} value={branch.id} className="grid min-h-11 cursor-pointer grid-cols-[1fr_1rem] items-center gap-2 rounded-sm px-3 py-2 text-sm outline-none data-highlighted:bg-raised data-selected:text-gold">
                  <Select.ItemText className="min-w-0 wrap-anywhere">{branch.name}</Select.ItemText>
                  <Select.ItemIndicator><Check aria-hidden className="size-4" /></Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
