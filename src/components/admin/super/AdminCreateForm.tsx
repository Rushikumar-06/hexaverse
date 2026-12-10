'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField, fieldProps, selectClass } from '../FormField';
import { api, ApiError, formObject } from '../api';

export type BranchOption = { id: string; name: string };

export function AdminCreateForm({ branches, defaultBranch }: { branches: BranchOption[]; defaultBranch?: string }) {
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setPending(true);
    setErrors({});
    setSummary(null);
    try {
      const data = formObject(form);
      await api('/api/admin/users', 'POST', data);
      toast.success(`${data.name} can now sign in with ${data.email}`);
      form.reset();
      router.refresh();
    } catch (err) {
      const e2 = err as ApiError;
      if (/email/i.test(e2.message)) setErrors({ email: e2.message });
      else {
        setErrors(e2.fields);
        setSummary(e2.message);
      }
    } finally {
      setPending(false);
    }
  }

  if (!branches.length) return <p className="text-muted">Create a branch first; every admin belongs to exactly one branch.</p>;

  return (
    <form onSubmit={submit} className="rounded-lg bg-surface ring-1 ring-white/8 grid gap-4 p-4 sm:p-6 shadow-md sm:grid-cols-2 xl:grid-cols-1">
      <FormField id="name" label="Full name" error={errors.name}>
        <Input {...fieldProps('name', errors)} required maxLength={100} autoComplete="off" />
      </FormField>
      <FormField id="email" label="Email (used to sign in)" error={errors.email}>
        <Input {...fieldProps('email', errors)} type="email" required autoComplete="off" />
      </FormField>
      <FormField id="branchId" label="Branch" error={errors.branchId} hint="An admin runs exactly one branch.">
        <select {...fieldProps('branchId', errors)} required defaultValue={defaultBranch ?? ''} className={selectClass}>
          <option value="" disabled>Choose a branch</option>
          {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
      </FormField>
      <FormField id="password" label="Password" error={errors.password} hint="At least 6 characters. Share it with the admin privately.">
        <Input {...fieldProps('password', errors)} type="text" required minLength={6} maxLength={200} autoComplete="new-password" spellCheck={false} />
      </FormField>
      {summary && <p role="alert" className="text-sm font-semibold text-danger sm:col-span-2 xl:col-span-1">{summary}</p>}
      <div className="sm:col-span-2 xl:col-span-1">
        <Button type="submit" disabled={pending}>{pending ? 'Creating…' : 'Create admin'}</Button>
      </div>
    </form>
  );
}
