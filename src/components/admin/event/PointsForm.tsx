'use client';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField, fieldProps, selectClass } from '../FormField';
import { api, ApiError, formObject } from '../api';

type Receipt = { amount: number; balanceAfter: number };

export function PointsForm({ endpoint, houses }: { endpoint: string; houses: { id: string; name: string; totalPoints: number }[] }) {
  const router = useRouter();
  // One id per entry: a retry after a network failure reuses it, so the server records it once.
  const requestId = useRef<string | null>(null);
  const [direction, setDirection] = useState<'add' | 'deduct'>('add');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [formKey, setFormKey] = useState(0);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setErrors({});
    setSummary(null);
    requestId.current ??= crypto.randomUUID();
    const d = formObject(e.currentTarget);
    const amount = Number(d.amount) * (direction === 'deduct' ? -1 : 1);
    const house = houses.find((h) => h.id === d.houseId)?.name ?? 'House';
    try {
      const r = await api<Receipt>(endpoint, 'POST', { houseId: d.houseId, amount, reason: d.reason, requestId: requestId.current });
      toast.success(`${house}: ${r.amount > 0 ? '+' : '−'}${Math.abs(r.amount)} points. New total ${r.balanceAfter}.`);
      requestId.current = null;
      setDirection('add'); // a deduction is the exception: never let it carry over to the next entry
      setFormKey((k) => k + 1);
      router.refresh();
    } catch (err) {
      const ae = err as ApiError;
      // Validation and rule errors mean this entry was not recorded: the next try is a new entry.
      if (ae.status >= 400 && ae.status < 500) requestId.current = null;
      setErrors(ae.fields ?? {});
      if (ae.status === 409) {
        // An earlier try with this id was recorded (the reply was lost, then the form was edited).
        setSummary('An earlier attempt was already recorded. Check the points history before posting again.');
        router.refresh();
      } else setSummary(ae.message);
    } finally {
      setPending(false);
    }
  }

  if (!houses.length) return <p className="border-[3px] border-dashed border-hairline bg-card p-6 text-muted-foreground">Add houses first; points are posted to a house.</p>;

  return (
    <form key={formKey} onSubmit={submit} className="surface grid gap-5 p-6 shadow-md" aria-label="Add or deduct points">
      <h2 className="text-lg font-bold">Add or deduct points</h2>
      <fieldset className="grid gap-1.5">
        <legend className="mb-1.5 text-sm font-semibold">Change</legend>
        <div className="inline-flex w-fit border-2 border-ink bg-paper-deep p-1">
          {(['add', 'deduct'] as const).map((dir) => (
            <label key={dir} className="flex h-9 cursor-pointer items-center gap-1.5 px-3 font-mono text-[0.7rem] font-bold tracking-[0.18em] uppercase has-checked:border-2 has-checked:border-ink has-checked:bg-card has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
              <input type="radio" name="direction" value={dir} checked={direction === dir} onChange={() => setDirection(dir)} className="sr-only" />
              {dir === 'add' ? <Plus aria-hidden className="size-4" /> : <Minus aria-hidden className="size-4" />}
              {dir === 'add' ? 'Add' : 'Deduct'}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
        <FormField id="houseId" label="House" error={errors.houseId}>
          <select {...fieldProps('houseId', errors)} required defaultValue="" className={selectClass}>
            <option value="" disabled>Choose a house…</option>
            {houses.map((h) => <option key={h.id} value={h.id}>{h.name} ({h.totalPoints})</option>)}
          </select>
        </FormField>
        <FormField id="amount" label="Points" error={errors.amount}>
          <Input {...fieldProps('amount', errors)} type="number" required min={1} step={1} inputMode="numeric" className="tabular-nums" />
        </FormField>
      </div>
      <FormField id="reason" label="Reason" error={errors.reason} hint="Shown in the points history. Correct a mistake with a new entry the other way.">
        <Input {...fieldProps('reason', errors)} required maxLength={500} placeholder="e.g. Won the football final" autoComplete="off" />
      </FormField>
      {summary && <p role="alert" className="text-sm font-semibold text-destructive">{summary}</p>}
      <div>
        <Button type="submit" disabled={pending} className={direction === 'deduct' ? 'bg-destructive text-white hover:bg-destructive/90' : undefined}>
          {pending ? 'Posting…' : direction === 'add' ? 'Add points' : 'Deduct points'}
        </Button>
      </div>
    </form>
  );
}
