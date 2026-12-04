import { NextRequest } from "next/server";
import { CSRF_COOKIE_NAME } from "@/lib/jwt";

/**
 * Verifies same-origin AND double-submit CSRF protection for mutating requests.
 */
export function verifySameOrigin(request: NextRequest): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const secFetchSite = request.headers.get("sec-fetch-site");
  if (secFetchSite === "cross-site") {
    return false;
  }

  const csrfCookie = request.cookies.get(CSRF_COOKIE_NAME)?.value;
  const csrfHeader = request.headers.get("x-csrf-token");
  if (csrfHeader && csrfCookie && csrfHeader !== csrfCookie) {
    return false;
  }

  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");

  if (origin === "null") {
    return false;
  }

  if (!origin && !referer) {
    return true;
  }

  const allowedHosts = new Set<string>();
  if (host) allowedHosts.add(host.toLowerCase());

  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (appUrl) {
    try {
      allowedHosts.add(new URL(appUrl).host.toLowerCase());
    } catch {
      // ignore invalid URL
    }
  }

  try {
    if (origin) {
      const originHost = new URL(origin).host.toLowerCase();
      return allowedHosts.has(originHost);
    }
    if (referer) {
      const refererHost = new URL(referer).host.toLowerCase();
      return allowedHosts.has(refererHost);
    }
  } catch {
    return false;
  }

  return false;
}

export function verifyCsrfForAdmin(request: NextRequest): boolean {
  if (!verifySameOrigin(request)) return false;
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }
  const csrfCookie = request.cookies.get(CSRF_COOKIE_NAME)?.value;
  const csrfHeader = request.headers.get("x-csrf-token");
  return Boolean(csrfCookie && csrfHeader && csrfCookie === csrfHeader);
}
