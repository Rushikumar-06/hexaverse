import { signedUrl } from '@/lib/cloudinary';
import { canServeMedia } from '@/services/media';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/public/media/[id]'>;

const WIDTHS = [320, 640, 1280];
// Publication is re-checked per request, so nothing may cache the bytes (§13).
const NO_STORE = { 'Cache-Control': 'private, no-store' };

export async function GET(req: Request, { params }: Ctx): Promise<Response> {
  try {
    const actor = await requireActor().catch(() => null); // admins may preview draft media
    const media = await canServeMedia((await params).id, actor);
    if (!media) return Response.json({ error: 'Not found' }, { status: 404, headers: NO_STORE });
    const w = Number(new URL(req.url).searchParams.get('w'));
    const upstream = await fetch(signedUrl(media.publicId, WIDTHS.includes(w) ? w : 640));
    if (!upstream.ok || !upstream.body) return Response.json({ error: 'Not found' }, { status: 404, headers: NO_STORE });
    return new Response(upstream.body, {
      headers: { ...NO_STORE, 'Content-Type': upstream.headers.get('content-type') ?? 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' },
    });
  } catch (e) {
    console.error(e);
    return Response.json({ error: 'Internal error' }, { status: 500, headers: NO_STORE });
  }
}
