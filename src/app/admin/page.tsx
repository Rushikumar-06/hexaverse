import { redirect } from 'next/navigation';
import { homeFor, pageActor } from '@/services/guard';

export default async function AdminHome() {
  redirect(homeFor(await pageActor()));
}
