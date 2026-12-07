'use client';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ApiError } from './api';

/**
 * Confirmation for consequential actions. The description must name the target and the consequences.
 * Optional `children` are extra form fields; their values reach onConfirm as FormData.
 */
export function ConfirmDialog({
  trigger, title, description, confirmLabel, destructive, quiet, onConfirm, children,
}: {
  trigger: ReactNode; title: string; description: ReactNode; confirmLabel: string; destructive?: boolean;
  /** Row-level trigger: a low-key text button instead of a filled one. */
  quiet?: boolean;
  onConfirm: (form: FormData) => Promise<void>; children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    try {
      await onConfirm(new FormData(e.currentTarget));
      setOpen(false);
    } catch (err) {
      setError(err instanceof ApiError ? (Object.values(err.fields)[0] ?? err.message) : 'Something went wrong. Try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); setError(null); }}>
      <DialogTrigger render={<Button variant={quiet ? 'ghost' : destructive ? 'destructive' : 'outline'} size="sm" className={quiet && destructive ? 'text-muted-foreground hover:bg-magenta-100 hover:text-destructive' : undefined} />}>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle className="text-lg font-bold">{title}</DialogTitle>
            <DialogDescription className="text-foreground/80">{description}</DialogDescription>
          </DialogHeader>
          {children}
          {error && <p role="alert" className="text-sm font-semibold text-destructive">{error}</p>}
          <DialogFooter className="border-t-[3px] border-ink bg-paper-deep">
            <DialogClose render={<Button variant="outline" type="button" />}>Cancel</DialogClose>
            <Button type="submit" disabled={pending} className={destructive ? 'bg-destructive text-white hover:bg-destructive/90' : undefined}>
              {pending ? 'Working…' : confirmLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
