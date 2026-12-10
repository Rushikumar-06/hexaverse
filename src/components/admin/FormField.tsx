import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';

/** Label + control + hint/error. The control gets aria-describedby/aria-invalid from the caller via `id`. */
export function FormField({ id, label, hint, error, children }: { id: string; label: string; hint?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-2 [overflow-wrap:anywhere]">
      <Label htmlFor={id} className="font-semibold">{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="text-sm font-semibold text-danger">{error}</p>
      ) : hint ? (
        <p id={`${id}-msg`} className="text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export const fieldProps = (id: string, errors: Record<string, string>) => ({
  id,
  name: id,
  'aria-invalid': errors[id] ? true : undefined,
  'aria-describedby': `${id}-msg`,
});

export const selectClass =
  'h-11 w-full rounded-md border-2 border-white/15 bg-raised px-3 text-base text-white transition-colors outline-none hover:border-white/30 focus-visible:border-gold focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive md:text-sm';
