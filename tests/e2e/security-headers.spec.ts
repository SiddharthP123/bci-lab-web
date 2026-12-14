import { expect, test } from "@playwright/test";

const STATIC_HEADERS = [
  "strict-transport-security",
  "x-content-type-options",
  "referrer-policy",
  "permissions-policy",
  "x-frame-options",
  "cross-origin-opener-policy",
];

function nonceFrom(csp: string): string {
  const match = /'nonce-([^']+)'/.exec(csp);
  if (!match?.[1]) throw new Error(`No nonce in CSP: ${csp}`);
  return match[1];
}

test("pages send the CSP and all security headers", async ({ request }) => {
  const res = await request.get("/");
  const headers = res.headers();
  for (const name of STATIC_HEADERS) expect(headers, name).toHaveProperty(name);

  const csp = headers["content-security-policy"] ?? "";
  expect(csp).toContain("'strict-dynamic'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).not.toContain("unsafe-inline");
  expect(csp).not.toContain("unsafe-eval");
  expect(headers["permissions-policy"]).toContain("serial=(self)");
  expect(headers).not.toHaveProperty("x-powered-by");
});

test("each request gets a different nonce", async ({ request }) => {
  const a = (await request.get("/")).headers()["content-security-policy"] ?? "";
  const b = (await request.get("/")).headers()["content-security-policy"] ?? "";
  expect(nonceFrom(a)).not.toBe(nonceFrom(b));
});

test("static assets send the security headers too", async ({
  page,
  request,
}) => {
  await page.goto("/");
  const src = await page
    .locator("script[src^='/_next/static/']")
    .first()
    .getAttribute("src");
  expect(src).toBeTruthy();
  const headers = (await request.get(src ?? "")).headers();
  for (const name of STATIC_HEADERS) expect(headers, name).toHaveProperty(name);
});

test("page loads with every script nonced and no CSP violations", async ({
  page,
}) => {
  // Record violations from before any page script runs.
  await page.addInitScript(() => {
    const w = window as unknown as { __cspViolations: string[] };
    w.__cspViolations = [];
    document.addEventListener("securitypolicyviolation", (e) => {
      w.__cspViolations.push(`${e.violatedDirective}: ${e.blockedURI}`);
    });
  });

  const response = await page.goto("/");
  const nonce = nonceFrom(
    (await response?.allHeaders())?.["content-security-policy"] ?? "",
  );
  await page.waitForLoadState("networkidle");

  const scriptNonces = await page.$$eval("script", (scripts) =>
    scripts.map((s) => (s as HTMLScriptElement).nonce),
  );
  expect(scriptNonces.length).toBeGreaterThan(0);
  for (const n of scriptNonces) expect(n).toBe(nonce);

  const violations = await page.evaluate(
    () => (window as unknown as { __cspViolations: string[] }).__cspViolations,
  );
  expect(violations).toEqual([]);
});

test("CSP blocks a script injected into the page markup", async ({ page }) => {
  // Simulate stored XSS: the server's real HTML and headers, plus a
  // nonce-less <script> in the markup (what unescaped user content would add).
  await page.route("/", async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace(
      "<body>",
      "<body><script>window.__injectedRan = true;</script>",
    );
    await route.fulfill({ response, body: html });
  });

  const violations: string[] = [];
  page.on("console", (msg) => {
    if (msg.text().includes("Content Security Policy"))
      violations.push(msg.text());
  });

  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const ran = await page.evaluate(
    () =>
      (window as unknown as { __injectedRan?: boolean }).__injectedRan === true,
  );
  expect(ran).toBe(false);
  expect(violations.length).toBeGreaterThan(0);
});

// The proxy skips only real API routes and built assets. A page whose path
// merely starts with the same letters (e.g. /api-docs) must still get a CSP.
for (const path of [
  "/api-docs",
  "/apiary",
  "/_next/staticky",
  "/favicon.ico-page",
]) {
  test(`look-alike path ${path} still gets a CSP`, async ({ request }) => {
    const res = await request.get(path);
    expect(res.headers()["content-security-policy"] ?? "").toContain("'nonce-");
  });
}
