# Third-party code

Every dependency and external service, why it is here, and what data it can see.
Add a row when adding anything (CLAUDE.md). No ad, social, tracking or embed scripts are allowed.

"Sees" means data from the site's users or recordings. Dev tools run only on our
machines and in CI, never in visitors' browsers.

## Runtime (shipped to the browser or server)

| Package          | Licence | Why                                         | Sees                      |
| ---------------- | ------- | ------------------------------------------- | ------------------------- |
| next             | MIT     | Framework, routing, server rendering, proxy | Page requests (on Vercel) |
| react, react-dom | MIT     | UI                                          | Nothing beyond the page   |

## Development and test (not shipped)

| Package                                                 | Licence          | Why                                 | Sees                       |
| ------------------------------------------------------- | ---------------- | ----------------------------------- | -------------------------- |
| typescript, @types/node, @types/react, @types/react-dom | Apache-2.0 / MIT | Types and strict checking           | Source code only           |
| eslint, eslint-config-next                              | MIT              | Linting, Next.js rules              | Source code only           |
| eslint-plugin-jsx-a11y                                  | MIT              | WCAG lint rules                     | Source code only           |
| eslint-plugin-regexp                                    | MIT              | Flags ReDoS-prone and buggy regexes | Source code only           |
| prettier, eslint-config-prettier                        | MIT              | Formatting                          | Source code only           |
| vitest                                                  | MIT              | Unit and DSP golden tests           | Source code, test fixtures |
| @playwright/test                                        | Apache-2.0       | Browser end-to-end tests            | Local test server only     |
| @axe-core/playwright (axe-core)                         | MPL-2.0          | Automated WCAG checks               | Local test pages only      |

## CI and repo services

| Tool                                                                                         | Licence                             | Why                                 | Sees                            |
| -------------------------------------------------------------------------------------------- | ----------------------------------- | ----------------------------------- | ------------------------------- |
| GitHub Actions: actions/checkout, actions/setup-node, actions/cache, actions/upload-artifact | MIT                                 | CI plumbing (pinned to commit SHAs) | Repository contents             |
| pnpm/action-setup                                                                            | MIT                                 | Installs pnpm in CI                 | Repository contents             |
| github/codeql-action                                                                         | MIT (CodeQL CLI under GitHub terms) | Static security analysis            | Repository contents             |
| gitleaks (binary, checksum-verified)                                                         | MIT                                 | Secret scanning of full git history | Repository contents and history |
| Renovate (GitHub app)                                                                        | AGPL-3.0 (hosted app)               | Dependency update pull requests     | Repository contents             |

## Hosting and services

| Service                    | Why                         | Sees                                                                 |
| -------------------------- | --------------------------- | -------------------------------------------------------------------- |
| GitHub                     | Code, CI, pull requests     | Repository, team accounts                                            |
| Vercel (from step 8 of M0) | Hosting, CDN, TLS, firewall | Page requests and IP addresses in short-lived logs. Never recordings |
| Supabase (from M5)         | Team sign-in                | Team login emails and user IDs. Never recordings                     |
