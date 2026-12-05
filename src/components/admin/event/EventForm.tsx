'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ConfirmDialog } from '../ConfirmDialog';
import { FormField, fieldProps, selectClass } from '../FormField';
import { api, ApiError, formObject } from '../api';
import { ImageUpload } from './ImageUpload';

export type EventValues = {
  id: string; name: string; slug: string; description: string; rules: string; guidelines: string;
  startDate: string; endDate: string; publicationState: 'draft' | 'published'; lifecycleStatus: 'upcoming' | 'ongoing' | 'completed';
  bannerMediaId: string | null; everPublished: boolean;
};

const toSlug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const area = 'rounded-lg border border-input bg-card px-3 py-2 text-sm aria-invalid:border-destructive';

export function EventForm({ branchId, base, event, publicPath }: { branchId: string; base: string; event?: EventValues; publicPath: string }) {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [slug, setSlug] = useState(event?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(!!event);
  const slugFrozen = !!event?.everPublished;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setErrors({});
    setSummary(null);
    const d: Record<string, unknown> = formObject(e.currentTarget);
    if (slugFrozen) delete d.slug;
    if (event) d.bannerMediaId = d.bannerMediaId || null;
    try {
      if (event) {
        await api(`/api/admin/branches/${branchId}/events/${event.id}`, 'PATCH', d);
        toast.success('Event saved');
        router.refresh();
      } else {
        const ev = await api<{ _id: string; name: string }>(`/api/admin/branches/${branchId}/events`, 'POST', d);
        toast.success(`${ev.name} created as a draft`);
        router.push(`${base}/${ev._id}/houses`);
      }
    } catch (err) {
      const ae = err as ApiError;
      setErrors(ae.fields ?? {});
      if (/slug/i.test(ae.message)) setErrors({ slug: ae.message });
      else if (/end date/i.test(ae.message)) setErrors({ endDate: ae.message });
      else setSummary(ae.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid max-w-2xl gap-5 rounded-xl border border-border bg-card p-6">
      <FormField id="name" label="Event name" error={errors.name}>
        <Input {...fieldProps('name', errors)} required maxLength={150} defaultValue={event?.name} autoComplete="off"
          onChange={(e) => { if (!slugTouched) setSlug(toSlug(e.target.value)); }} />
      </FormField>
      {slugFrozen ? (
        <FormField id="slug" label="Public link" hint="Fixed: this event has been published, so links to it may already be shared.">
          <p id="slug" className="rounded-lg bg-navy-100/60 px-3 py-2 text-sm">{publicPath}/{event!.slug}</p>
        </FormField>
      ) : (
        <FormField id="slug" label="Public link" error={errors.slug} hint={<>Shown as {publicPath}/<strong>{slug || 'your-event'}</strong>. Fixed once the event is first published.</>}>
          <Input {...fieldProps('slug', errors)} required maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug}
            title="Lowercase letters, numbers and single hyphens" onChange={(e) => { setSlugTouched(true); setSlug(e.target.value); }} />
        </FormField>
      )}
      <div className="grid gap-5 sm:grid-cols-2">
        <FormField id="startDate" label="First day" error={errors.startDate}>
          <Input {...fieldProps('startDate', errors)} type="date" required defaultValue={event?.startDate} />
        </FormField>
        <FormField id="endDate" label="Last day" error={errors.endDate} hint="Same as the first day for a one-day event.">
          <Input {...fieldProps('endDate', errors)} type="date" required defaultValue={event?.endDate} />
        </FormField>
      </div>
      {event && (
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField id="publicationState" label="Visibility" hint="Drafts are hidden from the public, including direct links.">
            <select {...fieldProps('publicationState', errors)} defaultValue={event.publicationState} className={selectClass}>
              <option value="draft">Draft (hidden)</option>
              <option value="published">Published (public)</option>
            </select>
          </FormField>
          <FormField id="lifecycleStatus" label="Status" hint="Set by hand; independent of visibility.">
            <select {...fieldProps('lifecycleStatus', errors)} defaultValue={event.lifecycleStatus} className={selectClass}>
              <option value="upcoming">Upcoming</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
            </select>
          </FormField>
        </div>
      )}
      {event && <ImageUpload name="bannerMediaId" label="Banner (optional)" value={event.bannerMediaId} branchId={branchId} eventId={event.id} />}
      <FormField id="description" label="Description (optional)" error={errors.description}>
        <textarea {...fieldProps('description', errors)} rows={3} maxLength={5000} defaultValue={event?.description} className={area} />
      </FormField>
      <FormField id="rules" label="Rules (optional)" error={errors.rules}>
        <textarea {...fieldProps('rules', errors)} rows={5} maxLength={20000} defaultValue={event?.rules} className={area} />
      </FormField>
      <FormField id="guidelines" label="Participation guidelines (optional)" error={errors.guidelines}>
        <textarea {...fieldProps('guidelines', errors)} rows={5} maxLength={20000} defaultValue={event?.guidelines} className={area} />
      </FormField>
      {summary && <p role="alert" className="text-sm font-semibold text-destructive">{summary}</p>}
      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>{pending ? 'Saving…' : event ? 'Save changes' : 'Create draft event'}</Button>
        {!event && <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>}
      </div>
    </form>
  );
}

export function DeleteEvent({ branchId, base, event }: { branchId: string; base: string; event: { id: string; name: string } }) {
  const router = useRouter();
  return (
    <ConfirmDialog
      destructive
      trigger="Delete event"
      title={`Delete ${event.name}?`}
      description={`This permanently deletes ${event.name} with all its houses, sports, categories, rounds, matches, points history, announcements and images. It disappears from the public site at once. This cannot be undone.`}
      confirmLabel="Delete event permanently"
      onConfirm={async () => {
        await api(`/api/admin/branches/${branchId}/events/${event.id}`, 'DELETE');
        toast.success(`${event.name} deleted`);
        router.push(base);
        router.refresh();
      }}
    />
  );
}
