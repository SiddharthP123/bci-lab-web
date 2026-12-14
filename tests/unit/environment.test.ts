import { describe, expect, it } from "vitest";

// Smoke test: the test runner works, and the Web Crypto API that CLAUDE.md
// rule 5 relies on (instead of Math.random) is available to our code.
describe("test environment", () => {
  it("provides Web Crypto randomness", () => {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    expect(bytes).toHaveLength(16);
    expect(crypto.randomUUID()).toMatch(
      /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/,
    );
  });
});
