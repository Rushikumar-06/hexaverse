import 'server-only';
import { v2 as cloudinary } from 'cloudinary';
import { env } from './env';

let configured = false;
function sdk() {
  if (!configured) {
    const e = env();
    cloudinary.config({ cloud_name: e.CLOUDINARY_CLOUD_NAME, api_key: e.CLOUDINARY_API_KEY, api_secret: e.CLOUDINARY_API_SECRET, secure: true });
    configured = true;
  }
  return cloudinary;
}

/** Uploads as an `authenticated` asset: only reachable through signed URLs. */
function upload(buf: Buffer, resource_type: 'image' | 'raw', folder: string): Promise<{ publicId: string }> {
  return new Promise((resolve, reject) => {
    sdk()
      .uploader.upload_stream({ resource_type, type: 'authenticated', folder }, (err, res) =>
        err || !res ? reject(err ?? new Error('Upload failed')) : resolve({ publicId: res.public_id }),
      )
      .end(buf);
  });
}

export const uploadImageBuffer = (buf: Buffer) => upload(buf, 'image', 'hexaverse');
/** Private log archives (operators only; never referenced by public records). */
export const uploadRawBuffer = (buf: Buffer) => upload(buf, 'raw', 'hexaverse-logs');

export function signedUrl(publicId: string, width: number): string {
  return sdk().url(publicId, { type: 'authenticated', sign_url: true, secure: true, width, crop: 'limit', fetch_format: 'auto', quality: 'auto' });
}

/** Resolves when the asset is gone (already-missing counts as gone). */
export async function destroyAsset(publicId: string, resourceType: 'image' | 'raw' = 'image'): Promise<void> {
  const r = await sdk().uploader.destroy(publicId, { type: 'authenticated', resource_type: resourceType, invalidate: true });
  if (r?.result !== 'ok' && r?.result !== 'not found') throw new Error(`Cloudinary destroy failed: ${r?.result}`);
}
