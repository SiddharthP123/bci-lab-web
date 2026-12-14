import type { NextConfig } from "next";
import { STATIC_SECURITY_HEADERS } from "./lib/security/headers";

const nextConfig: NextConfig = {
  // Cache Components / Partial Prerendering are off: they prerender a static
  // shell, which cannot carry a per-request CSP nonce (see proxy.ts).
  cacheComponents: false,
  partialPrefetching: false,

  // Don't advertise the framework.
  poweredByHeader: false,

  async headers() {
    return [{ source: "/:path*", headers: [...STATIC_SECURITY_HEADERS] }];
  },
};

export default nextConfig;
