'use client';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { logoutAction } from '@/components/admin/actions';
import { changePasswordAction } from './actions';

const fields = [
  { name: 'current', label: 'Current password', auto: 'current-password' },
  { name: 'next', label: 'New password (6+ characters)', auto: 'new-password' },
  { name: 'confirm', label: 'Confirm new password', auto: 'new-password' },
];

export default function ChangePasswordPage() {
  const [error, action, pending] = useActionState(changePasswordAction, null);
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="display text-5xl">Change your password</h1>
      <form action={action} className="flex flex-col gap-4">
        {fields.map((f) => (
          <div key={f.name} className="grid gap-2">
            <Label htmlFor={f.name}>{f.label}</Label>
            <Input id={f.name} name={f.name} type="password" autoComplete={f.auto} minLength={f.name === 'current' ? 1 : 6} required />
          </div>
        ))}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Change password'}</Button>
      </form>
      <form action={logoutAction}><Button type="submit" variant="ghost" className="w-full">Log out</Button></form>
    </main>
  );
}
