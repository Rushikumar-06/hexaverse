'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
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
    <>
      <header className="border-b border-white/8 bg-ground pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 md:px-6">
          <Link href="/" className="flex min-w-0 items-center gap-2.5">
            <Image src={logo} alt="" sizes="40px" className="h-10 w-auto shrink-0" loading="eager" />
            <span className="min-w-0 leading-none">
              <span className="display block text-2xl tracking-wide">{BRAND.name}</span>
              <span className="mt-0.5 block text-[0.65rem] font-bold tracking-[0.14em] text-gold uppercase">{BRAND.tagline}</span>
            </span>
          </Link>
          <Link href="/branches" className="tap inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-raised px-3 text-sm font-bold hover:bg-gold hover:text-on-gold md:px-4">
            <ArrowLeft aria-hidden className="size-4" /> Public site
          </Link>
        </div>
      </header>
      <main className="grid flex-1 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        <section aria-hidden className="relative isolate hidden items-end overflow-hidden bg-surface p-10 md:flex lg:p-14">
          <Backdrop className="opacity-50" />
          <div>
            <p className="display text-7xl leading-[0.9] lg:text-8xl">Run the<br /><span className="text-gold">scoreboard.</span></p>
            <p className="mt-5 max-w-[36ch] text-lg text-muted">Schedule matches, record winners and award house points for your branch.</p>
          </div>
        </section>
        <div className="mx-auto flex w-full max-w-md min-w-0 flex-col justify-start gap-6 px-4 pt-9 pb-10 md:justify-center md:px-8 md:py-14 lg:gap-8">
          <h1 className="display text-[clamp(2.5rem,9vw,3.5rem)] text-balance">Admin sign in</h1>
          <form action={action} className="flex flex-col gap-5 rounded-lg border border-white/8 bg-surface p-4 sm:p-6">
            <div className="grid gap-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required aria-invalid={error ? true : undefined} aria-describedby={error ? 'login-error' : undefined} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input id="password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" autoCapitalize="none" spellCheck={false} required aria-invalid={error ? true : undefined} aria-describedby={error ? 'login-error' : undefined} className="pr-12" />
                <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-controls="password" onClick={() => setShowPassword((shown) => !shown)} className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-md text-muted hover:text-white">
                  {showPassword ? <EyeOff aria-hidden className="size-5" /> : <Eye aria-hidden className="size-5" />}
                </button>
              </div>
            </div>
            {error && <p id="login-error" role="alert" className="text-sm font-semibold text-danger">{error}</p>}
            <Button type="submit" size="lg" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</Button>
          </form>
        </div>
      </main>
    </>
  );
}
