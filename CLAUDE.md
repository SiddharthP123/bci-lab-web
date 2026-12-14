# CLAUDE.md — BCI Lab website

Full build brief: `docs/brief.md`. This file is the short version Claude Code must follow. If the two disagree, ask.

Next.js 16 conventions differ from older versions: read `AGENTS.md` and the guides in `node_modules/next/dist/docs/` before writing Next.js code.

## Project

A website for a 3-person student BCI (brain–computer interface) project, in two halves:

- **Public scientific documentary** (no sign-in): scroll-driven story of the V1→V3 build, "How it works" chain, playgrounds on sample data, build log (MDX), results, datasets, ethics, team, legal pages.
- **Private lab** (`/lab`, team sign-in, allowlist of 3): records live from an Arduino over Web Serial, then analyses, decodes and compares sessions entirely in the browser.

The core design decision: **recordings never leave the user's device.** The server holds only the team's login data. Visitors are not tracked and nothing is collected from them.

## Stack

- Next.js (App Router, static export where possible) + TypeScript in `strict` mode, hosted on Vercel
- pnpm (only package manager), Node version pinned, lockfile committed
- Supabase Auth (passkey or magic link) + one `profiles` table with row-level security; migrations in `supabase/migrations/*.sql`
- Web Serial API for hardware; Web Workers for parsing and DSP; IndexedDB for local storage
- Charts: uPlot / WebGL for live traces, D3 for explainers
- Tooling: ESLint + Prettier, Vitest (unit + DSP golden tests), Playwright (e2e + axe), GitHub Actions CI, gitleaks, CodeQL, Renovate
- No AI features in V1

## Rules (non-negotiable)

1. **No recordings leave the device.** Serial data, sessions, labels and notes stay in the browser (memory, IndexedDB, or files the user exports). No `fetch`/beacon/analytics/error-tracking payload may contain recording data. Data reaches the public site only through a deliberate commit of a publish bundle.
2. **Auth is checked on the server.** Every `/lab` request and every API route verifies the Supabase session server-side (middleware/route handler). A client-side check alone is never trusted. Identify users by Supabase user ID, never email. Roles come from the database, never from the request. Signed-in responses send `Cache-Control: private, no-store`.
3. **Validate all input with zod**, on the server for requests and in workers for imported files and serial lines. No deep-merging of user JSON; use `Map` or `Object.create(null)` for input-keyed dictionaries. Treat serial input as untrusted: cap line length and buffer size.
4. **No `dangerouslySetInnerHTML`.** It is banned by lint. Do not disable the rule.
5. **No `Math.random()` for anything secret** (tokens, IDs, nonces). Use `crypto.getRandomValues` / `crypto.randomUUID`. Compare secrets in constant time.
6. **WCAG 2.2 AA.** Contrast ≥ 4.5:1 for text and ≥ 3:1 for UI, chart lines and focus rings, in both themes. Everything works by keyboard with a visible focus ring and a skip link. Every chart has a one-line summary and a "show data" table. Status is never shown by colour alone. Every animation has a `prefers-reduced-motion` still version.

Also:

- Secrets only in Vercel/Supabase environment settings. `.env*` is git-ignored. Only the Supabase _publishable_ key may reach the browser; never use the service-role key in frontend code.
- No regexes on untrusted input in server code; parsers split strings and enforce line limits.
- No third-party tracking, ad, social or embed scripts. Every new dependency gets a line in `THIRD_PARTY.md`.
- Strict CSP with nonces; `Permissions-Policy` allows only `serial=(self)`.
- Never weaken a check to get CI green (no `@ts-ignore`, `eslint-disable` or skipped tests without the user's approval).
- No medical or "mind-reading" claims. Every public result states its data, sample size and method. Footer and lab say: "Not a medical device; for learning and research only."

## Workflow

- **One milestone per pull request**, on its own branch (`m0-guardrails`, `m1-design-system`, …). **Never push to `main`.**
- Explain _why_ before each step; leave commands for the user to run and check.
- Stop at the end of each milestone for the user's review.
- Changes to auth, middleware, security headers or RLS need a second teammate's review.
- Update the progress log below at the end of each working session.

## Milestones

| #   | Milestone                                                                                                                                                                                                   | Done when                                                                                    |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| M0  | Repo and guardrails: Next.js + TS strict, pnpm, ESLint/Prettier, Vitest, Playwright, CI, gitleaks, CodeQL, Renovate, security headers + CSP, branch protection, Vercel project with preview protection      | An empty page deploys from a PR with all checks green, and securityheaders.com gives it an A |
| M1  | Design system: tokens (type, colour, both themes, channel palette), layout, components, chart frame with summary + "show data", reduced-motion and focus styles                                             | Component gallery passes axe with zero violations and works by keyboard alone                |
| M2  | DSP core + file analysis in a worker: CSV/JSON importer with `format_version`, notch/band-pass, Welch PSD, band power, alpha ratio with per-block stats, EMG RMS; golden tests against `analyse_session.py` | Real V1 CSV gives the same alpha ratio as the Python script, within 1%                       |
| M3  | Analyse, Decode, Compare pages; IndexedDB library; figure export and publish bundle                                                                                                                         | Import 3 sessions, train an alpha decoder with block-wise CV, compare sessions in one table  |
| M4  | Web Serial live: connect state machine, parser worker, ring buffer, live plots, signal-quality lights, protocol runner, recording to IndexedDB, reconnect with backoff                                      | 10-min recording at 500 Hz × 2 ch: 0 lost samples, < 100 ms latency, survives unplug/replug  |
| M5  | Auth and lab gate: Supabase sign-in, allowlist of 3, middleware check on /lab, RLS on `profiles`, cross-user read tests                                                                                     | A signed-out request to /lab is redirected by the server                                     |
| M6  | Documentary: home scroll story, How it works, playgrounds, build log (MDX), results, team page                                                                                                              | A first-time visitor can follow the V1 story on desktop and phone, reduced motion on and off |
| M7  | Legal and accessibility pass: privacy, terms, cookies, refund line, accessibility statement, credits, security.txt; manual keyboard + NVDA test; Lighthouse targets                                         | Every Legal and Security table item is ticked with a link to where it's done                 |
| M8  | Launch and operate: domain, alerts, runbook, postmortem template, restore drill, v1.0.0                                                                                                                     | Restore from a clean clone + Supabase backup works, and an alert reaches a phone             |

## Progress log

Newest first. One entry per session: date, milestone, what was done, what's next.

- **2026-12-14 · M0 ✅ complete** — merged as PR #1 (`2f2fba0`). Production https://bci-lab-web.vercel.app returns 200 with all headers; **securityheaders.com A+**.
  - Built: Node 26.15.0 + pnpm 12.29.0 pinned (pnpm `minimumReleaseAge` 1 day); Next.js 16.5 + strict TS; ESLint (no-danger, Math.random ban, regexp, jsx-a11y strict) + Prettier; Vitest; Playwright + axe; nonce CSP in `proxy.ts` + security headers (all pages render per request, Cache Components off; matcher exclusions anchored to whole path segments); CI, gitleaks, CodeQL, Renovate config (validated), THIRD_PARTY.md; `vercel.json` sets the Next.js framework.
  - Repo: public (free-plan branch protection + CodeQL), commit emails are GitHub noreply, `main` protected (PR + 3 required checks, up to date, admins included, no force-push). Vercel preview protection on (unauthenticated → SSO redirect).
  - Open: Renovate app installed but no first run seen yet (no Dependency Dashboard issue).
  - Deferred: Trusted Types with first client code (M1/M4); COEP in M4 if `SharedArrayBuffer` is used; CODEOWNERS + required code-owner review for auth/headers/RLS files in M5.
  - **Next:** M1 design system.
