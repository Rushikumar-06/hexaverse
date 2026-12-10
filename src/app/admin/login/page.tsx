'use client';

import Image from 'next/image';
import logo from '../../../../public/brand/hexaverse-mark.png';
import { useActionState, useState } from 'react';
import { BRAND } from '@/components/fest/brand';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Backdrop } from '@/components/admin/Shell';
import { login } from './actions';

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  const [showPassword, setShowPassword] = useState(false);
  return (
    <main className="grid flex-1 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <section aria-hidden className="relative isolate hidden flex-col justify-between overflow-hidden bg-surface p-12 md:flex">
        <Backdrop className="opacity-50" />
        <p className="text-[0.72rem] font-extrabold tracking-[0.16em] text-muted uppercase">{BRAND.name} · {BRAND.tagline}</p>
        <div>
          <p className="text-sm font-extrabold tracking-[0.16em] text-gold uppercase">Fest control room</p>
          <p className="display mt-4 text-7xl leading-[0.9] lg:text-8xl">Run the<br /><span className="text-gold">scoreboard.</span></p>
          <p className="mt-6 max-w-[40ch] text-lg text-muted">Schedule matches, record winners and award house points for your branch.</p>
        </div>
      </section>
      <div className="flex flex-col p-6 md:justify-center md:p-12">
        <div className="mx-auto flex w-full max-w-sm flex-col gap-8">
          <div className="relative isolate -mx-6 -mt-6 overflow-hidden bg-surface px-6 pt-6 pb-8 md:m-0 md:bg-transparent md:p-0">
            <Backdrop className="md:hidden" />
            <Image src={logo} alt={`${BRAND.name}, ${BRAND.tagline}`} sizes="96px" className="mb-4 h-24 w-auto md:hidden" priority />
            <p className="text-sm font-extrabold tracking-[0.16em] text-gold uppercase">Admins only</p>
            <h1 className="display mt-2 text-5xl">Admin sign in</h1>
          </div>
          <form action={action} className="flex flex-col gap-4 rounded-lg bg-surface p-5 ring-1 ring-white/8 md:p-6">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="username" required aria-invalid={error ? true : undefined} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" required aria-invalid={error ? true : undefined} />
              <Button type="button" variant="outline" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? 'Hide password' : 'Show password'}
              </Button>
            </div>
            {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
            <Button type="submit" size="lg" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</Button>
          </form>
        </div>
      </div>
    </main>
  );
}
