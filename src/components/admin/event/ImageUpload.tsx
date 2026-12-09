'use client';
import { useState } from 'react';
import { ImageUp, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

/**
 * Uploads on file choice and keeps the new media id in a hidden input named `name`,
 * so the surrounding form saves it like any other field. Empty value = no image.
 */
export function ImageUpload({ name, label, value, branchId, eventId }: { name: string; label: string; value: string | null; branchId: string; eventId: string | null }) {
  const [id, setId] = useState(value ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function choose(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return setError('Choose an image of 4 MB or less.');
    setBusy(true);
    setError(null);
    const body = new FormData();
    body.set('file', file);
    if (eventId) body.set('eventId', eventId);
    try {
      const res = await fetch(`/api/admin/branches/${branchId}/media`, { method: 'POST', body });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.error ?? 'Upload failed. Try again.');
      setId(data.id);
    } catch (err) {
      setError(err instanceof TypeError ? 'Could not reach the server. Try again.' : (err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const inputId = `${name}-file`;
  return (
    <div className="grid gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      <input type="hidden" name={name} value={id} />
      <div className="flex flex-wrap items-center gap-3">
        {id ? (
          // eslint-disable-next-line @next/next/no-img-element -- streamed through the checked media route, not optimisable
          <img src={`/api/public/media/${id}?w=320`} alt="" className={name === 'logoMediaId' ? 'team-logo size-16' : 'h-16 w-24 border border-hairline object-cover'} />
        ) : (
          <span className="grid h-16 w-24 place-items-center border-2 border-dashed border-hairline text-xs text-muted-foreground">No image</span>
        )}
        <label htmlFor={inputId} className="inline-flex h-9 cursor-pointer items-center gap-1.5 border-2 border-ink bg-card px-3 text-sm font-medium hover:bg-paper-deep has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-ring/50">
          <ImageUp aria-hidden className="size-4" />{busy ? 'Uploading…' : id ? 'Replace' : 'Upload'}
          <input id={inputId} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={choose} disabled={busy} />
        </label>
        {id && <Button type="button" variant="ghost" size="sm" onClick={() => setId('')}><X aria-hidden />Remove</Button>}
      </div>
      <p className={error ? 'text-sm font-semibold text-destructive' : 'text-sm text-muted-foreground'} role={error ? 'alert' : undefined}>
        {error ?? 'JPEG, PNG or WebP, up to 4 MB. Saved when you save the form.'}
      </p>
    </div>
  );
}
