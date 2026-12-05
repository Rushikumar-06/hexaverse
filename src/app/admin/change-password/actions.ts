'use server';
import { redirect } from 'next/navigation';
import { signIn, signOut } from '@/auth';
import { AppError } from '@/lib/errors';
import { changePassword } from '@/services/users';
import { requireActor } from '@/services/guard';

export async function changePasswordAction(_: string | null, form: FormData): Promise<string | null> {
  const actor = await requireActor({ allowMustChange: true }).catch(() => redirect('/admin/login'));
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
  await signIn('credentials', { email, password: next, redirectTo: '/admin' });
  return null;
}

export async function logoutAction() {
  await signOut({ redirectTo: '/admin/login' });
}
