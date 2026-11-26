import { NextRequest } from "next/server";

/**
 * Verifies same-origin for mutating requests (CSRF protection in addition to SameSite=Lax cookies).
 */
export function verifySameOrigin(request: NextRequest): boolean {
  const method = request.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host");

  if (!origin && !referer) {
    // Allow non-browser / curl API calls only if custom header or no Origin;
    // Browsers always send Origin or Referer on POST/PUT/DELETE/PATCH.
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
