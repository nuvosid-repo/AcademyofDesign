import { NextResponse } from "next/server";
import * as jose from "jose";

const secret = new TextEncoder().encode(
  process.env.JWT_SECRET || "your_super_secret_jwt_key_here"
);

// First-line server-side guard (Next 16 "proxy" convention, formerly middleware).
// Only runs for /admin/* and /student/* (see `config.matcher`) — the public
// website routes are never touched.
export async function proxy(request) {
  const { pathname } = request.nextUrl;

  const isAdmin = pathname.startsWith("/admin");
  const isStudent = pathname.startsWith("/student");
  const isPartner = pathname.startsWith("/partner");
  if (!isAdmin && !isStudent && !isPartner) return NextResponse.next();

  // Login pages must stay public.
  if (pathname.startsWith("/admin/login") || pathname.startsWith("/student/login") || pathname.startsWith("/partner/login")) {
    return NextResponse.next();
  }

  const area = isAdmin ? "admin" : isPartner ? "partner" : "student";
  const loginUrl = new URL(`/${area}/login`, request.url);
  // Admin, student and partner sessions use separate cookies so all can coexist.
  const cookieName = isAdmin ? "nuvosid_token_admin" : isPartner ? "nuvosid_token_partner" : "nuvosid_token_student";
  const token = request.cookies.get(cookieName)?.value;
  if (!token) return NextResponse.redirect(loginUrl);

  try {
    const { payload } = await jose.jwtVerify(token, secret);
    // Strict separation: each area accepts only its own role. A token for the
    // wrong area is sent to that area's login.
    if (payload.role !== area) return NextResponse.redirect(loginUrl);
    return NextResponse.next();
  } catch {
    return NextResponse.redirect(loginUrl);
  }
}

export const config = {
  matcher: ["/admin/:path*", "/student/:path*", "/partner/:path*"],
};
