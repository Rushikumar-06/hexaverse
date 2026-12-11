'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FormField, fieldProps } from '../FormField';
import { api, ApiError, formObject } from '../api';
import { BranchPicker, type BranchOption } from './BranchPicker';

/** `kind="volunteer"`: `branches` holds events instead, and the account is scoped to one event. */
export function AdminCreateForm({ branches, defaultBranch, kind = 'admin' }: { branches: BranchOption[]; defaultBranch?: string; kind?: 'admin' | 'volunteer' }) {
  const v = kind === 'volunteer';
  const field = v ? 'eventId' : 'branchId';
  const router = useRouter();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [resetCount, setResetCount] = useState(0);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setPending(true);
    setErrors({});
    setSummary(null);
    try {
      const data = formObject(form);
      await api(v ? '/api/admin/volunteers' : '/api/admin/users', 'POST', data);
      toast.success(`${data.name} can now sign in with ${data.email}`);
      form.reset();
      setResetCount((count) => count + 1);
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

  if (!branches.length) return <p className="text-muted">{v ? 'Create an event first; every volunteer works on exactly one event.' : 'Create a branch first; every admin belongs to exactly one branch.'}</p>;

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-lg border border-white/8 bg-surface p-4 sm:p-6 md:grid-cols-2 xl:grid-cols-1">
      <FormField id="name" label="Full name" error={errors.name}>
        <Input {...fieldProps('name', errors)} required maxLength={100} autoComplete="off" />
      </FormField>
      <FormField id="email" label="Email (used to sign in)" error={errors.email}>
        <Input {...fieldProps('email', errors)} type="email" required autoComplete="off" />
      </FormField>
      <FormField id={field} label={v ? 'Event' : 'Branch'} error={errors[field]}>
        <BranchPicker key={`${defaultBranch ?? ''}:${resetCount}`} id={field} name={field} placeholder={v ? 'Choose an event' : undefined} branches={branches} defaultBranch={defaultBranch} describedBy={errors[field] ? `${field}-msg` : undefined} invalid={Boolean(errors[field])} />
      </FormField>
      <FormField id="password" label="Password" error={errors.password} hint="At least 6 characters. Share it with them privately.">
        <Input {...fieldProps('password', errors)} type="text" required minLength={6} maxLength={200} autoComplete="new-password" spellCheck={false} />
      </FormField>
      {summary && <p role="alert" className="text-sm font-semibold text-danger md:col-span-2 xl:col-span-1">{summary}</p>}
      <div className="md:col-span-2 xl:col-span-1">
        <Button type="submit" disabled={pending} className="w-full md:w-auto xl:w-full">{pending ? 'Creating…' : v ? 'Create volunteer' : 'Create admin'}</Button>
      </div>
    </form>
  );
}
