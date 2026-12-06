import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';

/** Label + control + hint/error. The control gets aria-describedby/aria-invalid from the caller via `id`. */
export function FormField({ id, label, hint, error, children }: { id: string; label: string; hint?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-1.5">
      <Label htmlFor={id} className="font-semibold">{label}</Label>
      {children}
      {error ? (
        <p id={`${id}-msg`} className="text-sm font-semibold text-destructive">{error}</p>
      ) : hint ? (
        <p id={`${id}-msg`} className="text-sm text-muted-foreground">{hint}</p>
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
  'h-11 w-full rounded-lg border border-input bg-card px-3 text-sm transition-colors hover:border-navy-600 text-foreground aria-invalid:border-destructive';
