import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Optimistic redirect only: bounces visitors without a session cookie away from /admin.
// Real authorization happens in the admin layout and in guardAdmin() on every API route.
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  const hasSession = req.cookies.has("authjs.session-token") || req.cookies.has("__Secure-authjs.session-token");
  if (!hasSession) return NextResponse.redirect(new URL("/admin/login", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
