import { NextResponse, type NextRequest } from "next/server";
import { sanitizeLoginCallbackUrl } from "@/lib/security";

/**
 * Next.js 16 Proxy (lightweight pre-filtering only).
 * Does NOT perform database queries or treat cookie presence as authentication;
 * server-side DAL guards (`requireAuthenticatedUser`, `requireOnboardedUser`, `requireAdminUser`)
 * remain authoritative on every protected page and API route:
 * /dashboard, /me/*, /settings, /admin/*, /preparation/materials/*.
 * Public browsing (/jobs, /exams, /updates, /preparation, /privacy-policy,
 * /terms-and-conditions, /login, /auth/error, /api/auth/*) stays unobstructed.
 */
export function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // 1. Development-only route guard for /design-system in production
  if (
    pathname === "/design-system" &&
    process.env.NODE_ENV === "production"
  ) {
    return NextResponse.redirect(new URL("/jobs", request.url));
  }

  // 2. Sanitize callbackUrl on /login to prevent open redirects & malformed callbacks
  if (pathname === "/login" && searchParams.has("callbackUrl")) {
    const rawCallback = searchParams.get("callbackUrl");
    const safeCallback = sanitizeLoginCallbackUrl(rawCallback, "/dashboard");
    if (rawCallback !== safeCallback) {
      const cleanLogin = new URL("/login", request.url);
      cleanLogin.searchParams.set("callbackUrl", safeCallback);
      return NextResponse.redirect(cleanLogin);
    }
  }

  // 3. Normalize legacy ?auth= query param to ?authority= on /jobs
  if (
    pathname === "/jobs" &&
    searchParams.has("auth") &&
    !searchParams.has("authority")
  ) {
    const normalized = new URL(request.url);
    const authVal = normalized.searchParams.get("auth");
    normalized.searchParams.delete("auth");
    if (authVal) {
      normalized.searchParams.set("authority", authVal);
    }
    return NextResponse.redirect(normalized);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|brand/|.*\\.svg$|.*\\.png$).*)",
  ],
};
