'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Pencil, Plus, RotateCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { FormField, fieldProps, selectClass } from '../FormField';
import { api, ApiError, formObject } from '../api';

type Opt = { id: string; name: string };
export type MatchRefs = {
  houses: Opt[]; sports: Opt[];
  categories: (Opt & { sportId: string })[];
  rounds: (Opt & { sportId: string; categoryId: string | null })[];
  startDate: string; endDate: string;
};
export type MatchValues = {
  id: string; revision: number; sportId: string; categoryId: string | null; roundId: string | null;
  house1Id: string; house2Id: string; date: string; time: string; playingArea: string;
  house1Score: number | null; house2Score: number | null; winnerHouseId: string | null; status: string;
};

const STATUSES = [['upcoming', 'Upcoming'], ['ongoing', 'Ongoing'], ['completed', 'Completed'], ['postponed', 'Postponed'], ['cancelled', 'Cancelled']];
const num = (v: string) => (v === '' ? null : Number(v));

export function MatchForm({ endpoint, refs, match, label }: { endpoint: string; refs: MatchRefs; match?: MatchValues; label: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [pending, setPending] = useState(false);
  const [sportId, setSportId] = useState(match?.sportId ?? '');
  const [categoryId, setCategoryId] = useState(match?.categoryId ?? '');
  const [h1, setH1] = useState(match?.house1Id ?? '');
  const [h2, setH2] = useState(match?.house2Id ?? '');
  const [status, setStatus] = useState(match?.status ?? 'upcoming');

  const categories = refs.categories.filter((c) => c.sportId === sportId);
  // Rounds of the sport that are open to any category, or tied to the chosen one.
  const rounds = refs.rounds.filter((r) => r.sportId === sportId && (!r.categoryId || r.categoryId === categoryId));
  const name = (id: string) => refs.houses.find((h) => h.id === id)?.name ?? '';

  function reset(o: boolean) {
    setOpen(o);
    setErrors({});
    setSummary(null);
    setStale(false);
    if (o) {
      setSportId(match?.sportId ?? ''); setCategoryId(match?.categoryId ?? '');
      setH1(match?.house1Id ?? ''); setH2(match?.house2Id ?? ''); setStatus(match?.status ?? 'upcoming');
    }
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setErrors({});
    setSummary(null);
    const d = formObject(e.currentTarget);
    const body = {
      sportId: d.sportId, categoryId: d.categoryId || null, roundId: d.roundId || null,
      house1Id: d.house1Id, house2Id: d.house2Id, scheduledAt: `${d.date}T${d.time}:00+05:30`, playingArea: d.playingArea,
      status: d.status, house1Score: num(d.house1Score), house2Score: num(d.house2Score),
      winnerHouseId: d.status === 'completed' ? d.winnerHouseId || null : null,
      ...(match ? { revision: match.revision } : {}),
    };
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
            <DialogTitle className="text-lg font-bold">{match ? `Edit ${label}` : 'Schedule a match'}</DialogTitle>
            <DialogDescription className="text-foreground/80">
              Scores, winner and status save together. Points are never added automatically: post them under Leaderboard.
            </DialogDescription>
          </DialogHeader>
          <div className="grid max-h-[65vh] gap-5 overflow-y-auto pr-1">
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField id="sportId" label="Sport" error={errors.sportId}>
                <select {...fieldProps('sportId', errors)} required value={sportId} onChange={(e) => { setSportId(e.target.value); setCategoryId(''); }} className={selectClass}>
                  <option value="" disabled>Choose…</option>
                  {refs.sports.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </FormField>
              <FormField id="categoryId" label="Category (optional)" error={errors.categoryId}>
                <select {...fieldProps('categoryId', errors)} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} disabled={!categories.length} className={selectClass}>
                  <option value="">None</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </FormField>
              <FormField id="roundId" label="Round (optional)" error={errors.roundId}>
                <select key={`${sportId}:${categoryId}`} {...fieldProps('roundId', errors)} defaultValue={rounds.some((r) => r.id === match?.roundId) ? match!.roundId! : ''} disabled={!rounds.length} className={selectClass}>
                  <option value="">None</option>
                  {rounds.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </FormField>
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_7rem_auto_7rem_1fr] sm:items-end">
              <FormField id="house1Id" label="House 1" error={errors.house1Id}>
                <select {...fieldProps('house1Id', errors)} required value={h1} onChange={(e) => setH1(e.target.value)} className={selectClass}>
                  <option value="" disabled>Choose…</option>
                  {refs.houses.map((h) => <option key={h.id} value={h.id} disabled={h.id === h2}>{h.name}</option>)}
                </select>
              </FormField>
              <FormField id="house1Score" label="Score" error={errors.house1Score}>
                <Input {...fieldProps('house1Score', errors)} type="number" min={0} step="any" inputMode="decimal" defaultValue={match?.house1Score ?? ''} className="tabular-nums" />
              </FormField>
              <span aria-hidden className="hidden pb-2.5 text-sm text-muted-foreground sm:block">vs</span>
              <FormField id="house2Score" label="Score" error={errors.house2Score}>
                <Input {...fieldProps('house2Score', errors)} type="number" min={0} step="any" inputMode="decimal" defaultValue={match?.house2Score ?? ''} className="tabular-nums" />
              </FormField>
              <FormField id="house2Id" label="House 2" error={errors.house2Id}>
                <select {...fieldProps('house2Id', errors)} required value={h2} onChange={(e) => setH2(e.target.value)} className={selectClass}>
                  <option value="" disabled>Choose…</option>
                  {refs.houses.map((h) => <option key={h.id} value={h.id} disabled={h.id === h1}>{h.name}</option>)}
                </select>
              </FormField>
            </div>
            <p className="-mt-2 text-sm text-muted-foreground">Leave a score empty until play starts; 0 is a real score.</p>
            <div className="grid gap-4 sm:grid-cols-3">
              <FormField id="date" label="Date" error={errors.scheduledAt} hint={`Within the event: ${refs.startDate} to ${refs.endDate}.`}>
                <Input {...fieldProps('date', errors)} type="date" required min={refs.startDate} max={refs.endDate} defaultValue={match?.date ?? refs.startDate} />
              </FormField>
              <FormField id="time" label="Start time (IST)">
                <Input {...fieldProps('time', errors)} type="time" required defaultValue={match?.time ?? '09:00'} />
              </FormField>
              <FormField id="playingArea" label="Playing area" error={errors.playingArea}>
                <Input {...fieldProps('playingArea', errors)} maxLength={100} placeholder="Court 1" defaultValue={match?.playingArea} />
              </FormField>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="status" label="Status" error={errors.status}>
                <select {...fieldProps('status', errors)} value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
                  {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </FormField>
              {status === 'completed' ? (
                <FormField id="winnerHouseId" label="Winner" error={errors.winnerHouseId} hint="Chosen by you, never worked out from the scores.">
                  <select {...fieldProps('winnerHouseId', errors)} required defaultValue={match?.winnerHouseId ?? ''} className={selectClass}>
                    <option value="" disabled>Choose the winning house…</option>
                    {[h1, h2].filter(Boolean).map((id) => <option key={id} value={id}>{name(id)}</option>)}
                  </select>
                </FormField>
              ) : (
                match?.status === 'completed' && <p className="self-end rounded-lg bg-violet-100 px-3 py-2 text-sm">Reopening this match clears its winner.</p>
              )}
            </div>
          </div>
          {summary && (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm font-semibold text-destructive">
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
            <Button type="submit" disabled={pending || stale}>{pending ? 'Saving…' : match ? 'Save match' : 'Schedule match'}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
