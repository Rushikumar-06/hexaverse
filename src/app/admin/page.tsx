import { redirect } from 'next/navigation';
import { pageActor } from '@/services/guard';

export default async function AdminHome() {
  const a = await pageActor();
  redirect(a.role === 'super_admin' ? '/super-admin/dashboard' : '/admin/dashboard');
}
