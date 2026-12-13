import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/session-cookie";

/**
 * Cheap first gate for the dashboard.
 *
 * It only checks that a session cookie exists — the dashboard layout still
 * verifies the cookie with the backend. Doing this here keeps unauthenticated
 * requests from rendering dashboard pages (and calling the API) before the
 * redirect happens.
 */
export function proxy(request: NextRequest) {
  if (!request.cookies.get(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: "/dashboard/:path*",
};
