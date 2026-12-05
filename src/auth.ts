import 'server-only';
import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { AppError } from '@/lib/errors';
import { verifyLogin } from '@/services/users';

declare module 'next-auth' {
  interface Session { uid?: string; sv?: number }
  interface User { sv?: number }
}

class LoginError extends CredentialsSignin {
  constructor(code: 'invalid' | 'rate_limited') {
    super();
    this.code = code;
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: { strategy: 'jwt', maxAge: 12 * 60 * 60 },
  pages: { signIn: '/admin/login' },
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(c, req) {
        const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'unknown';
        try {
          const r = await verifyLogin(String(c.email ?? ''), String(c.password ?? ''), ip);
          return { id: r.id, sv: r.sessionVersion };
        } catch (e) {
          if (e instanceof AppError) throw new LoginError(e.status === 429 ? 'rate_limited' : 'invalid');
          throw e;
        }
      },
    }),
  ],
  callbacks: {
    // JWT carries only { uid, sv }; role/branch/active are re-read from the DB on every request.
    jwt: ({ token, user }) => (user ? { uid: user.id, sv: user.sv } : token),
    session: ({ session, token }) => ({ ...session, user: undefined, uid: token.uid as string, sv: token.sv as number }) as never,
  },
});
