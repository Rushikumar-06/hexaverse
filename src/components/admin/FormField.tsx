import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';

/** Label + control + hint/error. The control gets aria-describedby/aria-invalid from the caller via `id`. */
export function FormField({ id, label, hint, error, children }: { id: string; label: string; hint?: ReactNode; error?: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-2 [overflow-wrap:anywhere]">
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
  'h-11 w-full rounded-none border-2 border-ink bg-card px-3 text-base md:text-sm transition-colors hover:border-ink text-foreground aria-invalid:border-destructive';
