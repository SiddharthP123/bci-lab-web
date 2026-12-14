# BCI Lab website — build brief

Dec 14, 2026 · @Sid

## Decisions so far

The site has two halves:

- **a public scientific documentary** of the BCI build (V1 to V3)
- **a private lab** where the team records live from the Arduino over Web Serial and analyses, decodes and compares sessions

Recordings never leave the user's device, so the server holds no brain data. That one decision removes most of the legal and security burden in your lists.

| Question | Your answer | What it means for the build |
| --- | --- | --- |
| Audience | Public showcase + private lab for the 3-person team | No public accounts. Sign-in only for the team (allowlist of 3) |
| Hardware link | Web Serial in the browser | Chrome or Edge on desktop reads the Arduino directly; works only over HTTPS |
| Data storage | Only on the user's device | Recordings live in the browser (IndexedDB) or as files. The server stores team login data only |
| Scope of the production list | Right-size it, document the rest | Build what a small real site needs; write a one-line "when we'd need this" for heavier items |
| Look and feel | Scientific documentary | Scroll-driven story, animated diagrams, real data, calm and precise |
| Stack | Next.js + Vercel + Supabase auth | TypeScript throughout; signal processing in Web Workers in the browser |
| AI | None for now | No prompt-injection or AI data-access risk in V1 |
| Visitors | Nothing sold, nothing collected | No forms, emails or payments. Refund policy is one line; cookie-free analytics optional |

**Three items from your lists are intentionally not done:**

- **Collecting IDs to verify age.** It contradicts "don't collect unnecessary data". It would make you store identity documents, the most sensitive data the site could hold, to protect data the site doesn't store. Instead, the site collects nothing from visitors, and the lab is limited to adult teammates.
- **Unsubscribe links.** The site sends no marketing email. Sign-in emails from Supabase are transactional and need no unsubscribe link. Add it if you ever start a newsletter.
- **Kubernetes, sharding, multi-region, sagas, dead letter queues and similar.** A static site plus one auth provider has nothing for them to manage. Section 6 says, for each one, when it would become relevant.

This brief isn't legal advice. Before launch, have the privacy policy checked against India's DPDP Act 2023, and the UK/EU GDPR if Imperial or EU visitors matter, by someone qualified, e.g. through Imperial's data protection office.

## Architecture

Almost everything runs in the visitor's browser. The server side is a CDN serving static pages plus Supabase for the team's sign-in, so there's very little to attack, scale or keep running.

| Part | Runs where | Job |
| --- | --- | --- |
| Next.js app (static export where possible) | Vercel's global CDN | Serves the documentary pages and the lab's code. No server-side storage of recordings |
| Vercel edge | Vercel | TLS, HTTP/2 and HTTP/3, DDoS protection, firewall rules, security headers, rate limits on the few dynamic routes |
| Middleware gate on /lab | Vercel edge | Checks the Supabase session server-side before serving lab pages. A client-side check alone isn't trusted |
| Supabase Auth | Supabase (EU or India region) | Passkey or magic-link sign-in for 3 allowlisted accounts. One small `profiles` table with row-level security |
| Serial reader | Browser, Web Serial API | User clicks Connect, picks the Arduino port, and the page reads `t_us,ch1,...` lines at 500 Hz |
| Parser worker | Web Worker | Splits lines, validates them, writes into a fixed-size ring buffer. Keeps the page smooth |
| DSP worker | Web Worker | Filters (notch, band-pass), FFT/Welch spectra, band power, decoders. Same maths as `analyse_session.py`, checked against it |
| Storage | IndexedDB in the browser | Saved sessions, labels and notes. Export and import as CSV + JSON, the same format as the Python recorder |
| Charts | Main thread, WebGL/canvas | Live traces at 60 fps, spectra, spectrograms, comparisons |

The diagram below shows how data moves. Note the dashed boundary: nothing from the serial port or IndexedDB crosses to the internet.

*Diagram: Recordings never leave the laptop; the internet only serves pages and sign-in (site architecture · browser-side data path, CDN and auth)*

Samples flow from the Arduino through two workers to the screen and to on-device storage. The only traffic to the internet is downloading the site and signing in.

## Pages and features

The public side tells the story with real results. The lab does the work. Every result shown publicly comes from a lab session you chose to export, with its numbers and sample size stated.

### Public documentary (no sign-in)

| Page | What it does |
| --- | --- |
| **Home** | Scroll-driven story in chapters: the question → how a BCI works → the build → results → ethics → what's next. Opens on a real recorded trace that shifts into the alpha rhythm as the visitor scrolls past "eyes close" |
| **How it works** | Interactive chain: neuron → electrode → amplifier → ADC → filter → decoder. Each stage animates a real signal and explains it in a sentence or two |
| **Playgrounds** (sample data) | Filter playground (drag band-pass and notch sliders over a real recording), sampling/aliasing demo, alpha-switch replay, EMG envelope demo. Teaches the concepts in your learning guide |
| **Build log** | V1 → V2 → V3 timeline: photos, wiring diagrams, cost per version from the BOM, what failed and the fix. Written as MDX posts in the repo |
| **Results** | Curated findings, e.g. "alpha ratio 2.3× at 10 Hz, 3 people, 3 sessions each", with the plot and the method. No claim without its data |
| **Datasets** | Public data used (e.g. PhysioNet), with licence and citation |
| **Ethics & privacy** | What the project records, why, and how data is handled. Neural-data ethics in plain words |
| **Team / About** | The three of you, your roles, and a contact email (shown as text, not a form) |
| **Legal** | Privacy, terms, cookies, accessibility statement, a one-line refund note |

### Private lab (team sign-in)

| Tool | What you can do |
| --- | --- |
| **Connect** | Click Connect, pick the Arduino, and the page detects channels and the true sample rate from `t_us`. A status strip shows rate, lost samples (gaps), bad lines and the 71-minute timer wrap handled |
| **Signal quality** | Per-channel traffic light: flat line, stuck at the rail, too much 50 Hz, too much drift. Checked before every recording |
| **Live view** | Scrolling multi-channel traces with per-channel scale, filter toggles, live spectrum, live alpha/beta band power bars, EMG envelope, and markers added with key presses |
| **Protocol runner** | The same alpha / EMG / blink / jaw protocols as `record_session.py`, with on-screen cues, beeps and countdown, labelling every sample |
| **Sessions** | Library stored on the device: subject code (never a name), electrode sites, Pill IDs, skin prep, notes. Imports CSV + JSON from the Python recorder; exports the same format |
| **Analyse** | Filtered traces, spectrum per condition, spectrogram, band power over time, epochs by label. Alpha ratio per block with spread and a permutation test, so "2×" comes with how sure you can be |
| **Decode** | Train a threshold or LDA decoder on labelled blocks (cross-validated by block, never by random sample, so you can't leak between train and test). Confusion matrix, accuracy against chance, information transfer rate. **Live decode**: run the model on the stream and show the decision |
| **Compare** | Overlay sessions and get a metrics table: gel vs gold cup, NuPrep vs not, person vs person, alpha ratio over time. This is your experiment log |
| **Output** (V2) | A second Web Serial port sends decoded commands to the output Arduino (robot arm). Kept separate from the recording port and its power, as in the hardware guide |
| **Export** | Figures as PNG/SVG, a session report, and a "publish result" bundle (JSON + figure) that you commit to the repo for the Results page. Data reaches the public site only through a deliberate commit |

Web Serial works only in Chrome and Edge on desktop, over HTTPS, after a click. Other browsers get a clear message and can still use Analyse, Decode and Compare on imported files. On your laptop, the Arduino must be detached from WSL (`usbipd detach`) for the browser to see it.

## Design, motion and accessibility

The site should feel like a well-made science feature: real signals as the main visual, generous space, exact numbers, and motion that explains rather than decorates. It must meet **WCAG 2.2 AA**.

### Visual system

| Element | Choice | Why |
| --- | --- | --- |
| Type | A technical sans for text and a matching mono for numbers and code (e.g. IBM Plex Sans + Plex Mono, both under the SIL Open Font Licence), **self-hosted** | Lab-notebook feel; the mono makes values line up; self-hosting avoids calls to Google and the privacy issue they raise |
| Colour | Cool neutral greys, one accent, and a **colour-blind-safe channel palette** (e.g. Okabe–Ito) for EEG/EMG channels; separate good/warn/bad colours for signal quality | Channels must be distinguishable by everyone; status must never be colour alone |
| Themes | Light and dark, following the system setting, with a toggle | The lab gets used late at night; the documentary reads better light |
| Charts | uPlot or a WebGL line renderer for live and long traces; D3 for the bespoke explainer graphics. Units on every axis, tabular numerals | Live 4-channel × 500 Hz plotting needs canvas/WebGL; SVG chokes |
| Imagery | Your own photos of the build and wiring diagrams; optional 3D head with electrode sites (three.js) with a still-image fallback | Real build photos are the documentary's evidence |

### Motion

- Scroll-linked chapters using CSS scroll-driven animations where supported, falling back to a small library such as Motion or GSAP. Check the licence of whichever you choose.
- Animate only `transform` and `opacity`. Pause anything off-screen. Keep a 60 fps budget on a mid-range laptop.
- **Every animation has a still version** for `prefers-reduced-motion`. No autoplaying video with sound, and nothing that flashes more than 3 times a second.
- Motion explains something: a filter sweeping away 50 Hz hum, a band lighting up as power rises. No motion purely for show.

### Accessibility checklist (from your list, plus what it needs)

- **Alt text** on every image. Diagrams also get a text explanation. **Every chart gets a one-line summary and a "show data" table**, because a plot is invisible to a screen reader.
- **Contrast:** at least 4.5:1 for text and 3:1 for chart lines, focus rings and UI parts, checked in both themes. Signal quality uses icon + word + colour.
- **Keyboard:**
  - every control reachable in a sensible order, with a visible focus ring
  - a "skip to content" link
  - no keyboard traps inside plots
  - lab shortcuts (mark event, start/stop) listed on a help panel and never overriding screen-reader keys
- **Live updates:** connection and recording status announced with a polite live region, throttled so it isn't read out 500 times a second.
- **Testing:** automated axe/Lighthouse checks in CI, plus a manual pass with keyboard only and with NVDA (free on Windows) before each release.

### Performance targets

| Metric | Target |
| --- | --- |
| Largest Contentful Paint | under 2.5 s |
| Interaction to Next Paint | under 200 ms |
| Cumulative Layout Shift | under 0.1 |
| Live plot latency (sample → screen) | under 100 ms |

Images are served as AVIF/WebP at the right sizes, and heavy explainers load only when scrolled near.

### Tone of the words

Plain and exact. Say what was measured, on how many people, and how sure you can be. The footer and lab carry **"Not a medical device; for learning and research only."** No claims of reading thoughts.

## Legal and compliance

The site collects nothing from public visitors, and recordings never reach the server. Most of your list therefore becomes short, honest statements rather than systems. The only personal data on the server is the three teammates' login emails.

| Your item | Applies? | How it's handled |
| --- | --- | --- |
| Privacy policy | Yes | Plain-language page: who runs the site, what's processed (team login emails; server logs with IP addresses kept for a short time by Vercel), that recordings stay on the device, the processors used (Vercel, Supabase), retention, your rights under DPDP/GDPR, and contact details |
| Terms of service | Yes, short | Educational project, no warranty, not a medical device, acceptable use of the lab, licences of content and code |
| Refund policy | One line | "Nothing is sold on this site, so no payments or refunds apply." |
| Cookie policy | Yes, short | Lists the only cookies: the team's sign-in session cookie (strictly necessary). Analytics, if added, must be cookie-free |
| Cookie consent banner | **Not needed** if only strictly necessary cookies are used | Showing a banner you don't need is its own small dark pattern. If you ever add non-essential cookies, add a banner with Accept and Reject equally prominent and nothing pre-ticked |
| Check form consents | No forms | Contact is an email address shown as text. The lab's one "consent" is a recording checklist each teammate ticks per session, stored on the device |
| Don't collect unnecessary data | Core principle | No visitor accounts, no forms, no tracking. Lab sessions use subject codes (S01), never names |
| Audit 3rd-party SDKs | Yes | Allowed: Next.js, Supabase JS client, chart and animation libraries. No ad, social or tracking scripts; no embedded YouTube (link instead). A `THIRD_PARTY.md` lists each, why it's there and what data it sees |
| Remove dark patterns | Yes | No fake urgency, pre-ticked boxes or confirm-shaming |
| Remove hidden fees | N/A | Nothing is sold |
| Remove fake reviews | Yes | No testimonials. Any quote must be real, attributed and used with permission |
| Remove unsupported claims | Yes | Every result shows its data, sample size and method. No medical or "mind-reading" claims |
| Alt text, contrast, keyboard | Yes | See the accessibility checklist above, plus an accessibility statement page |
| Business details | Adapted | Not a business, so an "Operator" section instead: your names, Imperial College London (student project, if allowed), and a contact email. Check Imperial's rules before using the college name or logo |
| Age consent for kids | Minimal | Public pages collect nothing, so no age gate is needed. The lab is restricted to the adult team. If a minor is ever recorded, that needs written parental consent and ethics approval first |
| Collect IDs to verify age | **No (intentionally)** | Storing identity documents would create the most sensitive data on the site, to protect data that isn't there |
| Unsubscribe link in emails | N/A for now | Only transactional sign-in emails. Add unsubscribe + double opt-in if a newsletter is ever added |
| License fonts/images | Yes | OFL fonts self-hosted; own photos; library icons under their licences; PhysioNet data credited (ODC-By). `CREDITS.md` and a Credits page |
| Data deletion request | Yes | **Visitors:** nothing to delete. **Lab:** a "Delete all local data" button plus per-session delete. **Team accounts:** deleting the account removes the Supabase user and profile. The contact email handles requests within 30 days |

Also worth adding:

- an **accessibility statement**
- a **`security.txt`** (how to report a vulnerability)
- an **ethics note** saying recordings are of consenting teammates only
- dated **version numbers on every policy**, so changes are visible

## Security

The strongest protection is what the design leaves out: no visitor accounts, no stored recordings, no forms, no GraphQL, no SAML, no XML, no file storage on the server, no AI. Each row below says how an attack is prevented here, or why it can't apply.

### The 20 named attacks

| Attack | Defence in this build |
| --- | --- |
| HTTP/2 Rapid Reset | Handled at Vercel's edge; there's no self-run HTTP/2 server to patch |
| Login with a 52-character username | That bug came from building a cache key with bcrypt, which ignores everything past 72 bytes. Use Supabase's managed auth with **passkeys or magic links**, cap username and email length, and never build auth cache keys yourself |
| Forged SAML login | No SAML is used |
| nOAuth email spoof | Identify users by the provider's immutable user ID, not their email. Sign-in only for **3 allowlisted Supabase user IDs**; turn off automatic account linking by email |
| Brute-forcing 2FA with GraphQL aliases | No GraphQL. Rate limits apply per account as well as per IP |
| Replaying a 2FA code | Passkeys can't be replayed. If TOTP is used, Supabase checks each code; also keep sessions short |
| ReDoS (regex freezing the server) | No user input reaches regexes on the server. The CSV and serial parsers use simple splitting, not regex, with line-length limits; an ESLint rule flags risky regexes |
| JWT alg confusion / signing with the public key | Verify Supabase JWTs with a library that **pins the algorithm** (asymmetric keys via JWKS) and rejects `none` or a changed `alg`. Never hand-roll verification |
| Request smuggling | No self-run proxy chain; Vercel terminates and normalises requests |
| Cache poisoning | Only public static pages are cached. Anything signed-in is sent `Cache-Control: private, no-store`. Unkeyed headers never change page output |
| Spoofed IP header past the rate limit | Rate limits use the platform-verified client IP, **never a raw `X-Forwarded-For`** sent by the browser |
| A view bypassing row-level security | Postgres views run as their owner by default. Create any view with `security_invoker = true`, or don't use views. Tests prove one user can't read another's row |
| Predicting Math.random tokens | Never use `Math.random()` for anything secret; use `crypto.getRandomValues` / `crypto.randomUUID` |
| Guessing a token by timing | Compare secrets with a constant-time function (`crypto.timingSafeEqual`) |
| Padding oracle on cookies | No home-made cookie encryption. Session cookies come from Supabase; anything else uses AES-GCM via a vetted library |
| Prototype pollution leading to RCE | Validate every input with **zod** schemas; no deep-merging of user JSON; use `Map` or `Object.create(null)` for dictionaries built from input |
| Template injection | No server templates render user input; React escapes output; `dangerouslySetInnerHTML` is banned by lint |
| XXE file read | No XML parsing anywhere; imports are CSV/JSON only; no SVG uploads |
| WebSocket hijacking | No WebSockets in V1 (Web Serial is local). If a bridge is added later: check `Origin`, require a token in the first message, bind to localhost only |
| Unicode look-alike usernames | Usernames aren't public or chosen by users (allowlist). Any future display name is normalised (NFKC) and checked for confusable characters |

### Your 50-item checklist, grouped

| Items | Measure |
| --- | --- |
| 1–3, 11, 13, 14 Secrets (DB credentials, .env, hardcoded keys, build logs, git history, frontend JS) | Secrets only in Vercel/Supabase environment settings. `.env*` in `.gitignore`. **gitleaks** in pre-commit and CI. Only the Supabase *publishable* key reaches the browser; the service-role key is never used in the frontend. If a secret leaks, rotate it, don't just delete the commit |
| 4–7, 9, 33, 34, 49 Authentication, authorisation, other users' data, IDOR, trusted IDs and roles, tenant isolation | Server-side session check on every /lab request and API route. Postgres **row-level security deny-by-default**, policies keyed to `auth.uid()`. Roles come from the database, never from the request. Tests try to read another user's row and must fail |
| 8, 41 Misconfigured Supabase/buckets, excessive DB permissions | No storage buckets. RLS on every table (Supabase's security advisor run in CI). The app uses the least-privileged role |
| 10, 12, 36, 45 Debug pages, stack traces, source maps, internal dashboards | Production builds with no debug routes; generic error pages; full errors only in the logs; browser source maps not published (or uploaded privately to error tracking only); dashboards only behind Vercel/Supabase login |
| 15–20, 22 Client-only checks, input validation, SQL/NoSQL injection, XSS, CSRF, path traversal | Validate on the server with zod; Supabase client queries are parameterised; no string-built SQL; strict CSP blocks injected scripts; SameSite cookies plus Origin checks on mutations; no filesystem paths taken from user input |
| 21 Insecure file uploads | Imports are parsed **in the browser** and never uploaded. Size cap (e.g. 200 MB), CSV/JSON only, parsed in a worker with line limits |
| 23 SSRF | The server never fetches user-supplied URLs |
| 24–26 Password reset, sessions, JWT secrets | Passwordless (passkeys or magic links), so there's no password to reset. Short sessions with refresh rotation; asymmetric JWT signing keys, rotated by Supabase |
| 27 Permissive CORS | No cross-origin API; leave CORS off, the default same-origin behaviour |
| 28 Missing rate limits | Vercel firewall rules plus a per-IP and per-account limiter on sign-in and any API route |
| 29, 30 Public staging, default credentials | Vercel **deployment protection** on preview deployments; no default accounts; the Supabase dashboard is protected with 2FA |
| 31, 32 Webhooks, payment checks | None exist. If ever added: verify signatures, and check payment status on the server |
| 35 Logs with personal data | A log scrubber removes tokens, emails and IPs; never log request bodies; recording data never sent anywhere |
| 37, 38 Vulnerable or outdated dependencies | Lockfile committed; **Renovate or Dependabot**; `npm audit` and GitHub CodeQL in CI; GitHub Actions pinned to commit SHAs |
| 39, 40 Prompt injection, AI permissions | No AI in V1. If added: treat model output as untrusted, give it no tools that touch data, and keep the human in the loop |
| 42–44 Audit logs, monitoring, backups | Supabase auth audit log kept; uptime and error alerts (below); backups via git plus Supabase's daily backups; a tested restore runbook |
| 46, 47 Security headers, cookie flags | Strict **CSP with nonces**, HSTS (with preload), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `frame-ancestors 'none'`, and `Permissions-Policy` allowing only `serial=(self)`. Cookies: HttpOnly, Secure, SameSite=Lax or Strict |
| 48 Unencrypted sensitive data | TLS everywhere; Supabase encrypts at rest. Recordings stay local; optional at-rest encryption of IndexedDB with a key derived from a passphrase (Web Crypto) |
| 50 Over-trusting generated code | Every Claude Code change goes through a pull request you read; CI security checks must pass; security-critical files (auth, middleware, headers, RLS) need a second teammate's review |

### Extra measures I'd add

- **Trusted Types and Subresource Integrity:** block DOM-based script injection, and pin the hashes of any externally loaded scripts.
- **Serial input is untrusted:** a faulty or malicious device can send anything. Cap line length and buffer size, validate the numbers, and drop the rest.
- **Branch protection on `main`:** pull requests and passing CI required; no force-pushes; signed commits encouraged.
- **2FA on every account that can deploy** (GitHub, Vercel, Supabase, domain registrar). These are the real keys to the site.
- **Domain safety:** registrar lock, DNSSEC if offered, and CAA records naming only your certificate authority.
- **Abuse-resistant sign-in page:** same message whether or not an email is on the allowlist (no account enumeration), with a bot check (Cloudflare Turnstile) if it gets hammered.
- **Security review per release:** run OWASP ZAP baseline against a preview deploy, and fix findings before promoting it.
- **Incident basics:** a `SECURITY.md` saying how to report problems, plus a key-rotation checklist.

## Infrastructure and operations

The hardest systems problems here are in the browser, not the server: streaming 2,000 numbers a second through workers to the screen without lag, leaks or lost samples. So the browser gets serious engineering. The server patterns are built only where a static site plus auth needs them; the rest get a written "when we'd need this" note in `docs/architecture.md`.

**Build now** = part of V1. **Light** = a small, real version. **Document** = explained, not built.

### Delivery

| Items | Decision | How |
| --- | --- | --- |
| CI/CD, build caching | Build now | GitHub Actions: lint, type-check, unit tests, DSP golden tests, axe, gitleaks, CodeQL, then Vercel deploy. Cache the package store and Next.js build |
| Docker | Light | A dev container for a reproducible local setup (Node + Playwright). Production stays on Vercel |
| Blue-green, canary, rolling deploys, rollbacks | Light | Every pull request gets a preview deploy; promote to production when checks pass; Vercel's instant rollback returns to the previous version |
| Feature flags | Light | Flags in a typed config file for unfinished lab tools (e.g. Output) |
| Semantic versioning, API versioning, schema versioning | Build now | The site uses semver releases. **The recording file format carries a `format_version` field**; the importer handles old versions. Supabase schema changes are SQL migrations in the repo |
| Database migrations | Build now | `supabase/migrations/*.sql`, applied in CI to a test project first |
| Infrastructure as code, Terraform, Helm charts | Document | Vercel and Supabase settings recorded as code in the repo; Terraform makes sense once there are several environments or cloud resources; Helm only with Kubernetes |
| Dependency hell | Build now | One package manager (pnpm), lockfile, Renovate grouped updates, Node version pinned |

### Reliability inside the browser (where the hard problems are)

| Items | Decision | How |
| --- | --- | --- |
| Backpressure | Build now | Web Serial streams have backpressure; the parser drains continuously into a **fixed-size ring buffer**; if the UI falls behind, it drops display frames, never samples |
| Race conditions, thread safety | Build now | Port open/close guarded by a state machine (idle → connecting → streaming → closing). Workers communicate by messages or `SharedArrayBuffer` + `Atomics`; one owner per buffer |
| Memory leaks, garbage collection | Build now | Preallocated typed arrays (no per-sample objects); workers and listeners torn down on unmount; a 1-hour soak test watching heap size |
| Timeouts, retries, exponential backoff | Build now | Serial reconnect after an unplug: retry with backoff plus jitter (1 s, 2 s, 4 s, then up to 30 s); timeouts on auth calls |
| Circuit breakers | Light | Stop retrying the serial port after N failures and show a clear "check the cable" state |
| Clock skew | Build now | Use the **Arduino's `t_us`** as the time base, never the PC clock; handle the 71-minute wrap; report gaps |
| Idempotency | Light | Session import keyed by a content hash, so importing the same file twice doesn't duplicate it |
| Pub/sub, event-driven architecture | Build now (in-browser) | A typed event bus: `sample`, `marker`, `qualityChanged` and `decoderOutput` events feed the UI, recorder and decoder independently |
| Health checks, liveness and readiness | Light | An `/api/health` route; the lab shows device liveness (samples arriving?) and readiness (signal quality green) |
| Chaos engineering | Light | Deliberate tests: unplug USB mid-recording, flood garbage bytes, switch tabs, sleep the laptop. The lab must recover without losing saved data |

### Observability

| Items | Decision | How |
| --- | --- | --- |
| Monitoring, metrics, alerts, logging | Light | Uptime monitor on the homepage and health route; Vercel logs; error tracking (e.g. Sentry) with personal data scrubbed and browser recordings disabled; email alert on downtime or error spikes |
| SLOs, SLIs, error budgets | Light | **SLO: 99.5% monthly availability of public pages; LCP < 2.5 s at p75.** SLIs from uptime checks and Web Vitals. Error budget about 3.6 hours a month; if it's spent, fix reliability before adding features |
| Latency, throughput, P99 and tail latency | Build now | In the lab, measure sample-to-screen latency and track the p99; throughput = 500 Hz × channels with zero dropped samples |
| Distributed tracing, observability | Document | Single tier, so there's nothing to trace across services. Use OpenTelemetry if a backend service is added |
| Production incidents, on-call, postmortems | Light | `docs/runbook.md` (site down, key leaked, bad deploy → roll back) and a blameless postmortem template. "On call" = whoever deployed last, best effort |

### Security plumbing

| Items | Decision | How |
| --- | --- | --- |
| TLS, HTTP/2, HTTP/3, DNS | Build now (platform) | Vercel certificates with HSTS; domain DNS at the registrar with the protections above |
| WAF, DDoS protection, rate limiting | Build now (platform) | Vercel firewall and its DDoS mitigation; custom rules on /auth routes |
| Secrets management, IAM, OAuth, JWT rotation | Build now | Environment variables per environment; least-privilege access to GitHub/Vercel/Supabase for each teammate; Supabase handles token rotation |
| Encryption at rest and in transit | Build now | TLS everywhere; Supabase at-rest encryption; optional passphrase encryption of local sessions |
| CORS, CSRF, SQLi, XSS, SSRF | Build now | Covered in the Security section |
| Backups, disaster recovery, failover | Light | The code is in git and the content is in the repo, so redeploying recreates the site. Supabase backups cover the tiny auth DB. Restore drill once a term. Failover is Vercel's job |

### Scale and data (document only, because there's nothing to scale)

| Items | When it would matter |
| --- | --- |
| Load balancing, reverse proxies, API gateway, service discovery | When you run more than one backend service yourself; Vercel does this for static pages |
| Kubernetes, autoscaling, horizontal/vertical scaling | When you run long-lived services under variable load, e.g. a cloud decoding service for many users |
| Caching, CDN, edge caching, cache invalidation | **In use already**: static pages on Vercel's CDN, invalidated on each deploy; signed-in pages never cached |
| Cold starts, serverless limits | Only the health and auth routes are serverless; keep them tiny |
| Message queues, dead letter queues, sagas, distributed transactions | When there are several services that must agree, e.g. upload → process → notify pipelines |
| Database indexing, query optimisation, N+1, connection pooling | One tiny table: index on `user_id`; use Supabase's pooler; learn these when cloud sync arrives |
| Read replicas, sharding, partitioning, replication | When one database can't handle the load or data volume: far beyond 3 users |
| CAP theorem, eventual consistency, leader election, network partitions | If you add cloud sync with offline editing, decide what happens when two laptops edit one session offline (last-write-wins vs merge) |
| Optimistic/pessimistic locking, distributed locks, deadlocks | If two teammates can edit the same cloud session at once: optimistic locking with a version column |
| Long polling, server-sent events, WebSockets, gRPC, webhooks | Only when data streams between machines (e.g. live-streaming a session to teammates). Then WebSockets or WebRTC with authentication |
| TCP vs UDP | Relevant when you add Lab Streaming Layer: it uses UDP to discover streams and TCP to carry data |
| Multi-region deployment | Static pages are already served globally; the auth DB stays in one region |
| Cron jobs | A weekly GitHub Action for dependency and link checks |
| Cost optimisation | Free tiers of Vercel, Supabase and GitHub; set spending limits and billing alerts at ₹0 |

## Build plan for Claude Code

Build in this order:

1. Foundations and safety first.
2. The analysis engine on files you already have.
3. Live hardware.
4. The showcase polish.

It can run alongside the V1 hardware work, because Milestones 0–3 need only the CSVs your recorder already makes.

### Milestones

| # | Milestone | Done when |
| --- | --- | --- |
| M0 | **Repo and guardrails:** Next.js + TypeScript (strict), pnpm, ESLint/Prettier, Vitest, Playwright, GitHub Actions CI, gitleaks, CodeQL, Renovate, security headers + CSP, branch protection, Vercel project with preview protection | An empty page deploys from a pull request with all checks green, and securityheaders.com gives it an A |
| M1 | **Design system:** tokens (type, colour, both themes, channel palette), layout, components (buttons, tabs, sliders, data table, chart frame with summary + "show data"), reduced-motion and focus styles | A component gallery page passes axe with zero violations and works by keyboard alone |
| M2 | **DSP core + file analysis:** CSV/JSON importer with `format_version`, notch/band-pass, Welch PSD, band power, alpha ratio with per-block stats, EMG RMS, all in a worker. **Golden tests** compare its output with `analyse_session.py` on the same files | Loading your real V1 CSV gives the same alpha ratio as the Python script, to within 1% |
| M3 | **Analyse, Decode, Compare** pages on imported sessions; IndexedDB library; export of figures and the publish bundle | You can import 3 sessions, train an alpha decoder with block-wise cross-validation, and compare sessions in one table |
| M4 | **Web Serial live:** connect state machine, parser worker, ring buffer, live plots, signal-quality lights, protocol runner, recording to IndexedDB, reconnect with backoff | A 10-minute live recording at 500 Hz × 2 channels has 0 lost samples, under 100 ms display latency, and survives an unplug/replug |
| M5 | **Auth and lab gate:** Supabase passkey or magic-link sign-in, allowlist of 3, middleware check on /lab, RLS on `profiles`, tests proving another user's row is unreadable | A signed-out request to /lab is redirected by the server, not just hidden in the browser |
| M6 | **Documentary:** home scroll story, How it works chain, playgrounds on sample data, build log (MDX), results from the publish bundles, team page | A first-time visitor can follow the V1 story end to end on desktop and phone, with reduced motion on and off |
| M7 | **Legal and accessibility pass:** privacy, terms, cookies, refund line, accessibility statement, credits, security.txt; manual keyboard + NVDA test; Lighthouse targets met | Every item in the Legal and Security tables is ticked, with a link to where it's done |
| M8 | **Launch and operate:** domain, uptime and error alerts, runbook, postmortem template, restore drill, v1.0.0 release | Restoring from a clean clone + Supabase backup works, and an alert reaches your phone |

### Suggested repo layout

```text
bci-lab-site/
├── CLAUDE.md              ← context + rules for Claude Code (from this brief)
├── docs/brief.md          ← this document, exported as Markdown
├── docs/architecture.md   ← "build now / document" decisions
├── docs/runbook.md, SECURITY.md, THIRD_PARTY.md, CREDITS.md
├── app/                   ← Next.js routes: (site)/, lab/, legal/
├── components/            ← design system + charts
├── lib/dsp/               ← filters, FFT, decoders (pure TS, unit-tested)
├── lib/serial/            ← Web Serial state machine + parser
├── workers/               ← parser and DSP workers
├── content/               ← MDX build log + published result bundles
├── supabase/migrations/   ← SQL, RLS policies
└── tests/golden/          ← your V1 CSVs + Python outputs for comparison
```

### Starter prompt for Claude Code

Export this doc as Markdown into `docs/brief.md`, open the new repo folder in the terminal, run `claude`, and paste:

```text
Read docs/brief.md. It's the build brief for our BCI lab website.
First, write CLAUDE.md for this repo from it: project summary, stack, rules
(no recordings leave the device, server-side auth checks, zod validation,
no dangerouslySetInnerHTML, no Math.random for secrets, WCAG 2.2 AA),
and the milestone list with a progress log.
Then start M0 only. Explain why before each step, let me run and check
things myself, and stop at the end of M0 for my review. Open a pull
request per milestone; never push to main.
```

**Working rules:**

- One milestone per pull request.
- Read every diff before merging. Anything touching auth, middleware, headers or RLS gets a teammate's review too.
- Ask Claude Code to explain any line you don't understand before you accept it.
