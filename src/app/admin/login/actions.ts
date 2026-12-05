'use server';
import { AuthError, CredentialsSignin } from 'next-auth';
import { signIn } from '@/auth';

export async function login(_: string | null, form: FormData): Promise<string | null> {
  try {
    await signIn('credentials', { email: form.get('email'), password: form.get('password'), redirectTo: '/admin' });
    return null;
  } catch (e) {
    if (e instanceof CredentialsSignin && e.code === 'rate_limited') return 'Too many attempts. Wait 15 minutes and try again.';
    if (e instanceof AuthError) return 'Invalid email or password.';
    throw e; // includes the success redirect
  }
}
