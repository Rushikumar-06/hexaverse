import 'server-only';
import { z } from 'zod';

const schema = z.object({
  MONGODB_URI: z.string().min(1),
  AUTH_SECRET: z.string().min(1),
  CLOUDINARY_CLOUD_NAME: z.string().min(1),
  CLOUDINARY_API_KEY: z.string().min(1),
  CLOUDINARY_API_SECRET: z.string().min(1),
  APP_ORIGIN: z.url(),
});

// Parsed on call (not at import) so `next build` works without secrets; throws on missing vars.
export const env = () => schema.parse(process.env);
