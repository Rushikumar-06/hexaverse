import { Types } from 'mongoose';
import { Branch, Event } from '@/models';
import type { Actor } from '@/services/guard';

export const sa: Actor = { id: new Types.ObjectId().toString(), name: 'S', role: 'super_admin', branchId: null };
export const admin = (branchId: string): Actor => ({ id: new Types.ObjectId().toString(), name: 'Admin', role: 'branch_admin', branchId });
export const oid = () => new Types.ObjectId().toString();

/** Branch + event ids (as strings), event dates 2026-12-10..12. */
export async function mkEvent(slug = 'a', extra: Record<string, unknown> = {}) {
  const b = (await Branch.findOne({ slug })) ?? (await Branch.create({ name: slug, slug }));
  const ev = await Event.create({ branchId: b._id, name: 'E', slug: `e-${oid()}`, startDate: '2026-12-10', endDate: '2026-12-12', ...extra });
  return { b: String(b._id), e: String(ev._id) };
}
