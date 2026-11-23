import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken, getSessionFromCookie, getRefreshSessionFromCookie } from "@/lib/auth";

// Paths that require authentication
const AUTH_PATHS = ["/profile", "/admin"];
// Paths accessible only to guests (redirect if logged in)
const GUEST_PATHS = ["/login", "/register"];
// Company paths that require auth (only creating reviews)
const COMPANY_AUTH_PATHS = ["/company/create-review"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Edge-compatible: read cookies from request headers
  const cookieHeader = request.headers.get("cookie");
  const accessToken = getSessionFromCookie(cookieHeader);
  const userId = accessToken ? await verifyToken(accessToken, "access") : null;
  const isAuthenticated = Boolean(userId);
  const refreshToken = getRefreshSessionFromCookie(cookieHeader);
  const refreshUserId = refreshToken ? await verifyToken(refreshToken, "refresh") : null;
  const hasValidRefresh = Boolean(refreshUserId);

  // Guest-only paths: redirect logged-in users to home
  if (GUEST_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))) {
    if (isAuthenticated) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  // Not authenticated: redirect to login for protected paths
  if (!isAuthenticated) {
    if (
      AUTH_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/")) ||
      COMPANY_AUTH_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"))
    ) {
      // access منقضی شده ولی refresh معتبر است: بدون خروج اجباری، نشست را تازه کن
      if (hasValidRefresh) {
        const refreshUrl = new URL("/session/refresh", request.url);
        refreshUrl.searchParams.set("next", pathname + request.nextUrl.search);
        return NextResponse.redirect(refreshUrl);
      }

      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/profile/:path*",
    "/company/create-review/:path*",
    "/login",
    "/register",
  ],
};
