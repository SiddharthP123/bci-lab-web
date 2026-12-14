/**
 * Security headers and Content Security Policy.
 *
 * Security-critical: changes need a second teammate's review (CLAUDE.md).
 * Brief, Security section, items 46–47.
 */

/** A fresh, unpredictable CSP nonce: 16 random bytes, base64-encoded. */
export function createNonce(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes));
}

/**
 * Build the CSP for one page response.
 *
 * Scripts and styles run only if they carry this request's nonce
 * ('strict-dynamic' lets those trusted scripts load their own chunks).
 * Development needs 'unsafe-eval' (React debugging) and inline styles
 * (dev overlay); production needs neither.
 */
export function buildCsp(nonce: string, isDev: boolean): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": [
      "'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      ...(isDev ? ["'unsafe-eval'"] : []),
    ],
    "style-src": ["'self'", isDev ? "'unsafe-inline'" : `'nonce-${nonce}'`],
    "img-src": ["'self'", "blob:", "data:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
    ...(isDev ? {} : { "upgrade-insecure-requests": [] }),
  };
  return Object.entries(directives)
    .map(([name, values]) => [name, ...values].join(" "))
    .join("; ");
}

/**
 * Browser features the site may use. Only Web Serial, and only from our own
 * origin; everything else that touches hardware or the user is switched off.
 */
const PERMISSIONS_POLICY = [
  "serial=(self)",
  "usb=()",
  "hid=()",
  "bluetooth=()",
  "camera=()",
  "microphone=()",
  "geolocation=()",
  "payment=()",
  "display-capture=()",
  "interest-cohort=()",
  "browsing-topics=()",
].join(", ");

/** Headers that are the same on every response, including static assets. */
export const STATIC_SECURITY_HEADERS: ReadonlyArray<{
  key: string;
  value: string;
}> = [
  // 2 years, all subdomains, eligible for the browser preload list.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: PERMISSIONS_POLICY },
  // Same intent as CSP frame-ancestors 'none', for older browsers.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];
