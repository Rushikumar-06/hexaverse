import 'server-only';
import { z } from 'zod';
import { Announcement } from '@/models';
import { getEventForAdmin } from './events';
import { assertBranch, guardEvent, inEvent, withTx, type Actor } from './guard';

// Plain text: rendered as text, never as HTML.
const input = z.object({
  title: z.string().trim().min(1).max(200),
  message: z.string().trim().min(1).max(5000),
  displayOrder: z.number().int().min(0).max(10000).nullable().optional(),
});

export async function createAnnouncement(actor: Actor, branchId: string, eventId: string, data: unknown) {
  assertBranch(actor, branchId);
  const d = input.parse(data);
  return withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    const [a] = await Announcement.create([{ ...d, branchId, eventId }], { session: s });
    return a.toObject();
  });
}

export async function updateAnnouncement(actor: Actor, branchId: string, eventId: string, id: string, patch: unknown) {
  assertBranch(actor, branchId);
  const d = input.partial().parse(patch);
  return withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    await inEvent(Announcement, id, eventId, s, 'Announcement');
    return (await Announcement.findByIdAndUpdate(id, { $set: d }, { returnDocument: 'after', session: s }).lean())!;
  });
}

export async function removeAnnouncement(actor: Actor, branchId: string, eventId: string, id: string) {
  assertBranch(actor, branchId);
  await withTx(async (s) => {
    await guardEvent(branchId, eventId, s);
    await inEvent(Announcement, id, eventId, s, 'Announcement');
    await Announcement.deleteOne({ _id: id, eventId }, { session: s });
  });
}

/** displayOrder ascending (unset last), then newest first. */
export async function announcementsOf(eventId: string) {
  const list = await Announcement.find({ eventId }).sort({ createdAt: -1, _id: -1 }).lean();
  return list.sort((a, b) => (a.displayOrder ?? Infinity) - (b.displayOrder ?? Infinity));
}

export async function listAnnouncements(actor: Actor, branchId: string, eventId: string) {
  await getEventForAdmin(actor, branchId, eventId);
  return announcementsOf(eventId);
}
