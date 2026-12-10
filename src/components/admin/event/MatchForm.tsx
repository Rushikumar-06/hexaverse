'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Pencil, Plus, RotateCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { CATEGORIES, ROUNDS } from '@/lib/utils';
import { FormField, fieldProps, selectClass } from '../FormField';
import { api, ApiError, formObject } from '../api';

type Opt = { id: string; name: string };
export type MatchRefs = {
  houses: Opt[]; sports: Opt[];
  startDate: string; endDate: string;
};
export type MatchValues = {
  id: string; revision: number; sportId: string; category: string | null; round: string | null;
  house1Id: string; house2Id: string; date: string; winnerHouseId: string | null; status: string;
  /** Auto-fixture match: its bracket slot, and per side 'winner'/'loser' when that side fills from an earlier match. */
  slot?: string | null; fed1?: string | null; fed2?: string | null;
};

const STATUSES = [['upcoming', 'Upcoming'], ['ongoing', 'Ongoing'], ['completed', 'Done'], ['postponed', 'Postponed'], ['cancelled', 'Cancelled']];

export function MatchForm({ endpoint, refs, match, label }: { endpoint: string; refs: MatchRefs; match?: MatchValues; label: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [pending, setPending] = useState(false);
  const [sportId, setSportId] = useState(match?.sportId ?? '');
  const [h1, setH1] = useState(match?.house1Id ?? '');
  const [h2, setH2] = useState(match?.house2Id ?? '');
  const [status, setStatus] = useState(match?.status ?? 'upcoming');

  const name = (id: string) => refs.houses.find((h) => h.id === id)?.name ?? '';
  const fixture = !!match?.slot;

  function reset(o: boolean) {
    setOpen(o);
    setErrors({});
    setSummary(null);
    setStale(false);
    if (o) {
      setSportId(match?.sportId ?? '');
      setH1(match?.house1Id ?? ''); setH2(match?.house2Id ?? ''); setStatus(match?.status ?? 'upcoming');
    }
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setErrors({});
    setSummary(null);
    const d = formObject(e.currentTarget);
    const body: Record<string, unknown> = {
      sportId: d.sportId, category: d.category || null, round: d.round || null,
      house1Id: d.house1Id || null, house2Id: d.house2Id || null, scheduledAt: `${d.date}T00:00:00+05:30`, status: d.status,
      winnerHouseId: d.status === 'completed' ? d.winnerHouseId || null : null,
      ...(match ? { revision: match.revision } : {}),
    };
    // Fixture matches keep sport/category/round; fed sides fill themselves.
    if (fixture) for (const k of ['sportId', 'category', 'round']) delete body[k];
    if (match?.fed1) delete body.house1Id;
    if (match?.fed2) delete body.house2Id;
    try {
      await api(match ? `${endpoint}/${match.id}` : endpoint, match ? 'PATCH' : 'POST', body);
      toast.success(match ? 'Match saved' : 'Match scheduled');
      setOpen(false);
      router.refresh();
    } catch (err) {
      const ae = err as ApiError;
      if (ae.status === 409) setStale(true);
      setErrors(ae.fields ?? {});
      setSummary(ae.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={reset}>
      <DialogTrigger render={match ? <Button variant="outline" size="sm" /> : <Button />}>
        {match ? <><Pencil aria-hidden />Edit<span className="sr-only"> {label}</span></> : <><Plus aria-hidden />Schedule a match</>}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <form key={match?.revision} onSubmit={submit} className="grid gap-5">
          <DialogHeader>
            <DialogTitle className="font-sans text-xl font-extrabold">{match ? `Edit ${label}` : 'Schedule a match'}</DialogTitle>
            <DialogDescription className="text-foreground/80">
              {fixture
                ? 'Auto fixture: the winner and loser move on to their next matches when you save. Completing the final posts the points.'
                : 'Winner and status save together. Points are never added automatically: post them under Leaderboard.'}
            </DialogDescription>
          </DialogHeader>
          <div className="grid max-h-[65vh] gap-5 overflow-y-auto pr-1">
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField id="sportId" label="Sport" error={errors.sportId}>
                <select {...fieldProps('sportId', errors)} disabled={fixture} required value={sportId} onChange={(e) => setSportId(e.target.value)} className={selectClass}>
                  <option value="" disabled>Choose…</option>
                  {refs.sports.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </FormField>
              <FormField id="category" label="Category (optional)" error={errors.category}>
                <select {...fieldProps('category', errors)} disabled={fixture} defaultValue={match?.category ?? ''} className={selectClass}>
                  <option value="">None</option>
                  {Object.entries(CATEGORIES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </FormField>
              <FormField id="round" label="Round (optional)" error={errors.round}>
                <select {...fieldProps('round', errors)} disabled={fixture} defaultValue={match?.round ?? ''} className={selectClass}>
                  <option value="">None</option>
                  {Object.entries(ROUNDS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </FormField>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {([['house1Id', 'House 1', h1, setH1, h2, match?.fed1], ['house2Id', 'House 2', h2, setH2, h1, match?.fed2]] as const).map(([hk, hl, val, set, other, fed]) => fed ? (
                <FormField key={hk} id={hk} label={hl} hint={`Filled by the ${fed} of an earlier match.`}>
                  <p id={hk} className="rounded-md bg-raised px-3 py-2 text-sm">{name(val) || 'To be decided'}</p>
                </FormField>
              ) : (
                <FormField key={hk} id={hk} label={hl} error={errors[hk]}>
                  <select {...fieldProps(hk, errors)} value={val} onChange={(e) => set(e.target.value)} className={selectClass}>
                    <option value="">To be decided</option>
                    {refs.houses.map((h) => <option key={h.id} value={h.id} disabled={h.id === other}>{h.name}</option>)}
                  </select>
                </FormField>
              ))}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="status" label="Status" error={errors.status}>
                <select {...fieldProps('status', errors)} value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
                  {STATUSES.filter(([v]) => !fixture || v !== 'cancelled').map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </FormField>
              {status === 'completed' ? (
                <FormField id="winnerHouseId" label="Winner" error={errors.winnerHouseId}>
                  <select key={`${h1}:${h2}`} {...fieldProps('winnerHouseId', errors)} required defaultValue={[h1, h2].includes(match?.winnerHouseId ?? '') ? match!.winnerHouseId! : ''} className={selectClass}>
                    <option value="" disabled>Choose the winning house…</option>
                    {[h1, h2].filter(Boolean).map((id) => <option key={id} value={id}>{name(id)}</option>)}
                  </select>
                </FormField>
              ) : (
                match?.status === 'completed' && <p className="self-end rounded-md border border-gold/40 bg-gold/10 px-3 py-2 text-sm">Reopening this match clears its winner.</p>
              )}
            </div>
            <FormField id="date" label="Date" error={errors.scheduledAt} hint={`Within the event: ${refs.startDate} to ${refs.endDate}.`}>
              <Input {...fieldProps('date', errors)} type="date" required min={refs.startDate} max={refs.endDate} defaultValue={match?.date ?? refs.startDate} className="max-w-56" />
            </FormField>
          </div>
          {summary && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm font-semibold text-danger">
              {summary}
              {stale && (
                <Button type="button" variant="outline" size="sm" onClick={() => { setOpen(false); router.refresh(); }}>
                  <RotateCw aria-hidden />Reload match
                </Button>
              )}
            </div>
          )}
          <div className="flex justify-end gap-3 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" size="lg" disabled={pending || stale}>{pending ? 'Saving…' : match ? 'Save match' : 'Schedule match'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
