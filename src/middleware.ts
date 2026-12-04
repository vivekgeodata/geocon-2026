import { NextRequest, NextResponse } from "next/server";
import { ADMIN_SECURITY_LIMITS, isAdminRole } from "@/config/roles";
import {
  ADMIN_ACTIVITY_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  signAdminActivityToken,
  verifyAdminActivityToken,
  verifySessionToken,
} from "@/lib/jwt";

function shouldUseSecureCookie(): boolean {
  const url = process.env.NEXT_PUBLIC_APP_URL || "";
  return url.startsWith("https://");
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  const isApi = pathname.startsWith("/api/");
  const isAdminRoute = pathname.startsWith("/admin") || pathname.startsWith("/api/admin");

  if (!session) {
    if (isApi) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }
    const loginUrl = new URL(isAdminRoute ? "/admin/login" : "/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (session.mustChangePassword && pathname !== "/change-password") {
    if (isApi) {
      return NextResponse.json(
        {
          error: "You must change your temporary password before continuing.",
          code: "MUST_CHANGE_PASSWORD",
        },
        { status: 403 }
      );
    }
    return NextResponse.redirect(new URL("/change-password", request.url));
  }

  if (isAdminRoute) {
    if (!isAdminRole(session.role)) {
      if (isApi) {
        return NextResponse.json({ error: "Administrator access required" }, { status: 403 });
      }
      return NextResponse.redirect(new URL("/admin/login?error=forbidden", request.url));
    }

    const actToken = request.cookies.get(ADMIN_ACTIVITY_COOKIE_NAME)?.value;
    const actPayload = actToken ? await verifyAdminActivityToken(actToken) : null;
    if (!actPayload || actPayload.userId !== session.userId) {
      if (isApi) {
        return NextResponse.json(
          { error: "Admin session expired due to inactivity. Please sign in again." },
          { status: 401 }
        );
      }
      const loginUrl = new URL("/admin/login?reason=idle", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    const refreshed = await signAdminActivityToken(session.userId);
    const res = NextResponse.next();
    res.cookies.set(ADMIN_ACTIVITY_COOKIE_NAME, refreshed, {
      httpOnly: true,
      sameSite: "lax",
      secure: shouldUseSecureCookie(),
      path: "/",
      maxAge: ADMIN_SECURITY_LIMITS.idleTimeoutSeconds,
    });
    return res;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/change-password",
    "/admin/:path*",
    "/api/user/:path*",
    "/api/admin/:path*",
  ],
};
