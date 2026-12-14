import { describe, expect, it } from "vitest";
import { STATIC_SECURITY_HEADERS, buildCsp, createNonce } from "./headers";

describe("createNonce", () => {
  it("returns 16 random bytes as base64", () => {
    const nonce = createNonce();
    expect(atob(nonce)).toHaveLength(16);
  });

  it("is different every time", () => {
    const nonces = new Set(Array.from({ length: 100 }, createNonce));
    expect(nonces.size).toBe(100);
  });
});

describe("buildCsp (production)", () => {
  const csp = buildCsp("abc123", false);

  it("only allows scripts and styles carrying the nonce", () => {
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).toContain("style-src 'self' 'nonce-abc123'");
  });

  it("never allows inline or eval in production", () => {
    expect(csp).not.toContain("unsafe-inline");
    expect(csp).not.toContain("unsafe-eval");
  });

  it("blocks framing, plugins and base-tag hijacking", () => {
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("upgrade-insecure-requests");
  });
});

describe("buildCsp (development)", () => {
  it("adds only what the dev server needs", () => {
    const csp = buildCsp("abc123", true);
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).not.toContain("upgrade-insecure-requests");
  });
});

describe("STATIC_SECURITY_HEADERS", () => {
  const byName = new Map(STATIC_SECURITY_HEADERS.map((h) => [h.key, h.value]));

  it("allows Web Serial only from our own origin", () => {
    const policy = byName.get("Permissions-Policy") ?? "";
    expect(policy).toContain("serial=(self)");
    for (const feature of policy
      .split(", ")
      .filter((f) => !f.startsWith("serial="))) {
      expect(feature).toMatch(/=\(\)$/);
    }
  });

  it("sets HSTS for at least one year", () => {
    const maxAge = /max-age=(\d+)/.exec(
      byName.get("Strict-Transport-Security") ?? "",
    );
    expect(Number(maxAge?.[1])).toBeGreaterThanOrEqual(31_536_000);
  });
});
