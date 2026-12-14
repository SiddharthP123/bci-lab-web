/**
 * Runs before every page request. Generates a per-request CSP nonce.
 * Security-critical: changes need a second teammate's review (CLAUDE.md).
 */
import { NextResponse, type NextRequest } from "next/server";
import { buildCsp, createNonce } from "@/lib/security/headers";

export function proxy(request: NextRequest) {
  const nonce = createNonce();
  const csp = buildCsp(nonce, process.env.NODE_ENV === "development");

  // Next.js reads the nonce from the request's CSP header and stamps it on
  // its own scripts. x-nonce lets our server components read it too.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    // Every page, except API routes, built assets and the favicon (they get
    // the static security headers from next.config.ts instead), and except
    // link prefetches. Each exclusion is a whole path segment or exact file,
    // so look-alike pages (/api-docs, /apiary) still get a CSP.
    {
      source: "/((?!api/|_next/static/|_next/image$|favicon\\.ico$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
