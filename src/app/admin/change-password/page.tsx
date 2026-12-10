'use client';
import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Backdrop } from '@/components/admin/Shell';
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
    <main className="flex flex-1 flex-col">
      <div className="relative isolate overflow-hidden border-b border-white/8 bg-surface">
        <Backdrop />
        <div className="mx-auto w-full max-w-sm px-6 py-10 md:py-14">
          <p className="text-sm font-extrabold tracking-[0.16em] text-gold uppercase">Your account</p>
          <h1 className="display mt-2 text-5xl leading-[0.92]">Change your password</h1>
        </div>
      </div>
      <div className="mx-auto flex w-full max-w-sm flex-col gap-4 p-6">
        <form action={action} className="flex flex-col gap-4 rounded-lg bg-surface p-5 ring-1 ring-white/8 md:p-6">
          {fields.map((f) => (
            <div key={f.name} className="grid gap-2">
              <Label htmlFor={f.name}>{f.label}</Label>
              <Input id={f.name} name={f.name} type="password" autoComplete={f.auto} minLength={f.name === 'current' ? 1 : 6} required />
            </div>
          ))}
          {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
          <Button type="submit" disabled={pending}>{pending ? 'Saving…' : 'Change password'}</Button>
        </form>
        <form action={logoutAction}><Button type="submit" variant="ghost" className="w-full">Log out</Button></form>
      </div>
    </main>
  );
}
