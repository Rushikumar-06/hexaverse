// Env defaults for tests only; real values come from .env.
process.env.AUTH_SECRET ??= 'test-secret-test-secret-test-secret';
process.env.APP_ORIGIN ??= 'http://localhost:3000';
process.env.MONGODB_URI ??= 'mongodb://placeholder';
process.env.CLOUDINARY_CLOUD_NAME ??= 'test';
process.env.CLOUDINARY_API_KEY ??= 'test';
process.env.CLOUDINARY_API_SECRET ??= 'test';
