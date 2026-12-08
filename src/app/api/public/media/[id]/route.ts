import { signedUrl } from '@/lib/cloudinary';
import { canServeMedia } from '@/services/media';
import { requireActor } from '@/services/guard';

type Ctx = RouteContext<'/api/public/media/[id]'>;

const WIDTHS = [320, 640, 1280];
const NO_STORE = { 'Cache-Control': 'private, no-store' };
// Published media: the CDN keeps the redirect for 10 min, so most views reach neither this function nor the DB.
// An unpublished or deleted image can stay reachable that long (spec §13, relaxed for free-tier hosting).
const SHARED = { 'Cache-Control': 'public, max-age=300, s-maxage=600' };

/** Checks publication, then redirects to Cloudinary: the image bytes never pass through Vercel. */
export async function GET(req: Request, { params }: Ctx): Promise<Response> {
  try {
    const { id } = await params;
    const w = Number(new URL(req.url).searchParams.get('w'));
    const width = WIDTHS.includes(w) ? w : 640;
    const go = (publicId: string, headers: Record<string, string>) => new Response(null, { status: 302, headers: { ...headers, Location: signedUrl(publicId, width) } });

    const pub = await canServeMedia(id, null);
    if (pub) return go(pub.publicId, SHARED);
    // Admins may preview draft media; never cached, so a draft never lands in the shared cache.
    const actor = await requireActor().catch(() => null);
    const own = actor && (await canServeMedia(id, actor));
    if (own) return go(own.publicId, NO_STORE);
    return Response.json({ error: 'Not found' }, { status: 404, headers: NO_STORE });
  } catch (e) {
    console.error(e);
    return Response.json({ error: 'Internal error' }, { status: 500, headers: NO_STORE });
  }
}
