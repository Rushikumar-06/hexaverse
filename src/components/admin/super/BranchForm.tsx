'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField, fieldProps } from '../FormField';
import { ConfirmDialog } from '../ConfirmDialog';
import { api, ApiError, formObject } from '../api';

type Branch = { _id: string; name: string; slug: string; description: string };
const toSlug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

export function BranchForm({ branch }: { branch?: Branch }) {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [slug, setSlug] = useState(branch?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setErrors({});
    setSummary(null);
    const data = formObject(e.currentTarget);
    try {
      if (branch) {
        await api(`/api/admin/branches/${branch._id}`, 'PATCH', { name: data.name, description: data.description });
        toast.success('Branch saved');
        router.refresh();
      } else {
        const created = await api<{ _id: string; name: string }>('/api/admin/branches', 'POST', data);
        toast.success(`${created.name} created`);
        router.push(`/super-admin/branches/${created._id}`);
      }
    } catch (err) {
      const e2 = err as ApiError;
      setErrors(e2.fields ?? {});
      if (/slug/i.test(e2.message)) setErrors({ slug: e2.message });
      else setSummary(e2.message);
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid max-w-xl gap-5 rounded-xl border border-border bg-card p-6" noValidate={false}>
      <FormField id="name" label="Branch name" error={errors.name}>
        <Input
          {...fieldProps('name', errors)} required maxLength={100} defaultValue={branch?.name} autoComplete="off"
          onChange={(e) => { if (!branch && !slugTouched) setSlug(toSlug(e.target.value)); }}
        />
      </FormField>
      {branch ? (
        <FormField id="slug" label="Public link" hint="Fixed: links to this branch may already be shared.">
          <p id="slug" className="rounded-lg bg-navy-100/60 px-3 py-2 text-sm">/branches/{branch.slug}</p>
        </FormField>
      ) : (
        <FormField id="slug" label="Public link" error={errors.slug} hint={<>Shown as /branches/<strong>{slug || 'your-branch'}</strong>. Can’t be changed later.</>}>
          <Input
            {...fieldProps('slug', errors)} required maxLength={60} pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug}
            title="Lowercase letters, numbers and single hyphens"
            onChange={(e) => { setSlugTouched(true); setSlug(e.target.value); }}
          />
        </FormField>
      )}
      <FormField id="description" label="Description (optional)" error={errors.description}>
        <textarea
          {...fieldProps('description', errors)} maxLength={2000} rows={4} defaultValue={branch?.description}
          className="rounded-lg border border-input bg-card px-3 py-2 text-sm aria-invalid:border-destructive"
        />
      </FormField>
      {summary && <p role="alert" className="text-sm font-semibold text-destructive">{summary}</p>}
      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>{pending ? 'Saving…' : branch ? 'Save changes' : 'Create branch'}</Button>
        {!branch && <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>}
      </div>
    </form>
  );
}

export function DeleteBranch({ branch }: { branch: { id: string; name: string } }) {
  const router = useRouter();
  return (
    <ConfirmDialog
      destructive
      trigger="Delete branch"
      title={`Delete ${branch.name}?`}
      description={`This permanently deletes ${branch.name}: all its events with their houses, matches, points history, announcements and images, and its admin accounts (signed out at once). It disappears from the public site immediately. This cannot be undone.`}
      confirmLabel="Delete branch permanently"
      onConfirm={async () => {
        await api(`/api/admin/branches/${branch.id}`, 'DELETE');
        toast.success(`${branch.name} deleted`);
        router.push('/super-admin/branches');
        router.refresh();
      }}
    />
  );
}
