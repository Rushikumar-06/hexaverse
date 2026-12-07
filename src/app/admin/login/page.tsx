'use client';

import Image from 'next/image';
import logo from '../../../../public/brand/hexaverse-logo.png';
import { useActionState, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { login } from './actions';

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  const [showPassword, setShowPassword] = useState(false);
  return (
    <main className="grid flex-1 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <section aria-hidden className="field hidden flex-col justify-between p-12 md:flex">
        <Image src={logo} alt="" sizes="176px" className="crest -my-4 h-44 w-auto self-start" priority />
        <div className="enter">
          <p className="kicker text-accent">Fest control room</p>
          <p className="display mt-4 text-7xl lg:text-8xl">Run the<br />scoreboard.</p>
          <p className="mt-6 max-w-[40ch] text-lg text-paper/70">Schedule matches, record winners and award house points for your branch.</p>
        </div>
        <p className="kicker text-[0.6875rem] text-paper/70">Hexaverse · NIAT Sports Fest</p>
      </section>
      <div className="flex flex-col justify-center p-6 md:p-12">
      <div className="enter mx-auto flex w-full max-w-sm flex-col gap-8">
      <div>
        <Image src={logo} alt="Hexaverse, NIAT Sports Fest" sizes="128px" className="-mt-4 mb-2 h-32 w-auto md:hidden" priority />
        <p className="kicker text-ink-soft"><span aria-hidden className="mr-2 inline-block h-2 w-6 bg-accent" />Admins only</p>
        <h1 className="display mt-2 text-5xl">Admin sign in</h1>
      </div>
      <form action={action} className="flex flex-col gap-4">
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
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" size="lg" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</Button>
      </form>
      </div>
      </div>
    </main>
  );
}
