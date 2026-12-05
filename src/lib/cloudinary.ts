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

/** Uploads as an `authenticated` asset: only reachable through signed URLs our media route issues. */
export function uploadImageBuffer(buf: Buffer): Promise<{ publicId: string }> {
  return new Promise((resolve, reject) => {
    sdk()
      .uploader.upload_stream({ resource_type: 'image', type: 'authenticated', folder: 'hexaverse' }, (err, res) =>
        err || !res ? reject(err ?? new Error('Upload failed')) : resolve({ publicId: res.public_id }),
      )
      .end(buf);
  });
}

export function signedUrl(publicId: string, width: number): string {
  return sdk().url(publicId, { type: 'authenticated', sign_url: true, secure: true, width, crop: 'limit', fetch_format: 'auto', quality: 'auto' });
}

/** Resolves when the asset is gone (already-missing counts as gone). */
export async function destroyAsset(publicId: string): Promise<void> {
  const r = await sdk().uploader.destroy(publicId, { type: 'authenticated', resource_type: 'image', invalidate: true });
  if (r?.result !== 'ok' && r?.result !== 'not found') throw new Error(`Cloudinary destroy failed: ${r?.result}`);
}
