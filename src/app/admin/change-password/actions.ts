'use server';
import { redirect } from 'next/navigation';
import { AuthError } from 'next-auth';
import { signIn } from '@/auth';
import { AppError } from '@/lib/errors';
import { changePassword } from '@/services/users';
import { requireActor } from '@/services/guard';

export async function changePasswordAction(_: string | null, form: FormData): Promise<string | null> {
  const actor = await requireActor().catch(() => redirect('/admin/login'));
  const next = String(form.get('next') ?? '');
  if (next !== form.get('confirm')) return 'New passwords do not match.';
  let email: string;
  try {
    ({ email } = await changePassword(actor.id, String(form.get('current') ?? ''), next));
  } catch (e) {
    if (e instanceof AppError && e.status !== 401) return e.message;
    redirect('/admin/login');
  }
  // sessionVersion changed, so the old JWT is now invalid: sign in again with the new password.
  // The password is already changed; if this sign-in fails (e.g. rate limited), send them to log in by hand.
  try {
    await signIn('credentials', { email, password: next, redirectTo: '/admin' });
  } catch (e) {
    if (e instanceof AuthError) redirect('/admin/login');
    throw e; // includes the success redirect
  }
  return null;
}
