import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Protect all /dashboard routes at Edge Server level
  if (pathname.startsWith("/dashboard")) {
    const hasAuthCookie =
      request.cookies.has("auth_session") ||
      request.cookies.has("laravel_session") ||
      request.cookies.has("XSRF-TOKEN") ||
      request.cookies.has("access_token");

    if (!hasAuthCookie) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // 2. Redirect authenticated users away from /login
  if (pathname === "/login") {
    const hasAuthCookie =
      request.cookies.has("auth_session") ||
      request.cookies.has("laravel_session") ||
      request.cookies.has("XSRF-TOKEN") ||
      request.cookies.has("access_token");

    if (hasAuthCookie) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login"],
};
