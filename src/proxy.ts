import { NextResponse, type NextRequest } from 'next/server';

// UX only: bounce visitors without a session cookie to the login page.
// The security boundary is requireActor() in every admin page, action and API route.
export function proxy(req: NextRequest) {
  const hasSession = req.cookies.has('authjs.session-token') || req.cookies.has('__Secure-authjs.session-token');
  if (hasSession || req.nextUrl.pathname === '/admin/login') return NextResponse.next();
  return NextResponse.redirect(new URL('/admin/login', req.url));
}

export const config = { matcher: ['/admin/:path*', '/super-admin/:path*'] };
