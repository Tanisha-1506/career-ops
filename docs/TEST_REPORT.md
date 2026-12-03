# CareerOps 2.0 — Verification, Security & Test Report (`docs/TEST_REPORT.md`)

**Executed At:** 2026-12-04T01:55:42+05:30 (IST)  
**Runtime:** Node.js `v22.14.0` LTS · npm `10.9.2` · Next.js `15.5.29` · Windows x64

---

## 1. Automated Quality Gate Summary

| Verification Gate | Command | Result | Measured Output |
| :--- | :--- | :--- | :--- |
| **TypeScript Strict Check** | `npm run typecheck` (`tsc --noEmit`) | **PASS** | `0` errors across all strict-mode server, domain, knowledge, DB, and UI files. |
| **ESLint Static Analysis** | `npm run lint` (`next lint`) | **PASS** | `✔ No ESLint warnings or errors` (`next/core-web-vitals` + `next/typescript`). |
| **Unit, Security & Mocked AI Suite** | `npm run test:coverage` (`node --experimental-test-coverage --test tests/run-tests.mjs`) | **PASS (`15/15`)** | `15` passed, `0` failed across 2 suites in `10.2s` (`93.11%` overall line coverage, `93.81%` function coverage). |
| **Production Bundle Build** | `npm run build` (`next build`) | **PASS** | Compiled in `27.9s`; `18/18` routes compiled; shared First Load JS `103 kB`; individual route bundles `3.05 kB – 8.20 kB`. |
| **Production HTTP, Security Header & A11y Probe** | `next start` + automated HTTP probe | **PASS** | All `10` UI routes returned `HTTP 200` (`26–49 ms` warm) with skip-link + `<main>` landmarks; all `5` security headers verified; `GET /api/ai/status` -> `200`; invalid `POST` on all `4` AI routes -> `400`. |

---

## 2. Executed Code Coverage Breakdown (`node --experimental-test-coverage`)

| Module | Line % | Branch % | Function % | Notes |
| :--- | ---: | ---: | ---: | :--- |
| `src/lib/validation/schemas.ts` | **100.00%** | **100.00%** | **100.00%** | Digital Twin v2, Assessment (`0–45h`), KB, Scenario, and AI output schemas |
| `src/lib/domain/opportunities-catalog.ts` | **100.00%** | **100.00%** | **100.00%** | Class 10 + UG opportunities with `recordKind`, `region`, and `expiresAt` |
| `src/lib/domain/roadmap-validator.ts` | **100.00%** | **91.18%** | **100.00%** | 3-color DFS cycle detection, self-loops, unknown prerequisites, duplicate IDs |
| `src/lib/domain/weekly-scheduler.ts` | **100.00%** | **89.36%** | **85.71%** | `0h/week` study pause, priority packing, Sprint Part 1 split, `.ics` export |
| `src/lib/knowledge/career-kb.ts` | **99.22%** | **95.24%** | **100.00%** | 10 primary-source pathways + stale/URL/duplicate KB validator |
| `src/lib/domain/demo-profiles.ts` | **98.54%** | **83.33%** | **83.33%** | Class 10 Ananya primary persona + Engineering & Commerce presets |
| `src/lib/domain/scenario-lab.ts` | **98.32%** | **87.80%** | **71.43%** | Counterfactual pause, hour shift, budget, and career-switch simulator |
| `src/lib/domain/intelligence.ts` | **97.42%** | **76.30%** | **90.63%** | Deterministic Offline Intelligence Engine across all 5 capabilities |
| `src/lib/security/guardrails.ts` | **97.12%** | **90.20%** | **100.00%** | 2,000-key rate limiter, NFKC/bidi/tag sanitizer, SSRF-safe HTTPS validator |
| `src/lib/domain/career-engine.ts` | **85.97%** | **82.81%** | **98.08%** | Prerequisite locks, `0` remaining weeks on completion, revision approvals |
| `src/lib/db/twin-store.ts` | **70.67%** | **52.38%** | **87.50%** | Node memory adapter + `v1->v2` migration + quarantine salvage (browser `window.indexedDB` branches require browser DOM) |
| `src/lib/ai/gemini-client.ts` | **65.70%** | **58.33%** | **81.25%** | Mocked `401`, `429`, `NO_VERIFIED_MODEL`, retry recovery & SHA-256 cache (`searchGroundedOpportunities` requires live key) |
| **All Compiled Files** | **93.11%** | **79.79%** | **93.81%** | Zero unsigned native `.node` test dependencies |

---

## 3. Verified Production Route & Bundle Metrics

| Route | Bundle Size | First Load JS | HTTP Status | Warm Latency | Landmark Check |
| :--- | ---: | ---: | :---: | ---: | :---: |
| `/` (Landing & Demo Loader) | `3.16 kB` | `152 kB` | `200` | `335.5 ms` (cold) | Skip-link + `<main>` OK |
| `/onboarding` (4-Step Wizard) | `6.73 kB` | `159 kB` | `200` | `49.1 ms` | Skip-link + `<main>` OK |
| `/dashboard` (Command Centre) | `5.77 kB` | `158 kB` | `200` | `48.0 ms` | Skip-link + `<main>` OK |
| `/discover` (Pathway Explorer) | `5.54 kB` | `158 kB` | `200` | `39.5 ms` | Skip-link + `<main>` OK |
| `/roadmap` (DAG Roadmap) | `6.65 kB` | `159 kB` | `200` | `38.0 ms` | Skip-link + `<main>` OK |
| `/scenarios` (Scenario Lab) | `4.78 kB` | `157 kB` | `200` | `34.6 ms` | Skip-link + `<main>` OK |
| `/opportunities` (Opportunity Radar) | `8.20 kB` | `160 kB` | `200` | `29.1 ms` | Skip-link + `<main>` OK |
| `/mentor` (Context Mentor) | `3.63 kB` | `156 kB` | `200` | `40.7 ms` | Skip-link + `<main>` OK |
| `/profile` (Digital Twin v2) | `3.91 kB` | `156 kB` | `200` | `39.8 ms` | Skip-link + `<main>` OK |
| `/settings` (System & Privacy) | `3.05 kB` | `155 kB` | `200` | `26.4 ms` | Skip-link + `<main>` OK |

---

## 4. Verified HTTP Security Headers (`GET /`)
- `Content-Security-Policy`: `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`
- `X-Frame-Options`: `DENY`
- `X-Content-Type-Options`: `nosniff`
- `Referrer-Policy`: `strict-origin-when-cross-origin`
- `Permissions-Policy`: `camera=(), microphone=(), geolocation=(), interest-cohort=()`

---

## 5. Honest Status of External / Credential-Gated Checks
- **Live Gemini Cloud API Execution (`BLOCKED — Pending Key`):** Neither local `.env.local` nor the live Vercel deployment (`https://career-ops-jakx.vercel.app/api/ai/status`) currently has `GEMINI_API_KEY` configured. All Gemini adapter error paths (`MISSING_API_KEY`, `INVALID_API_KEY`, `NO_VERIFIED_MODEL`, `RATE_LIMITED`, `MALFORMED_OUTPUT`, retry recovery, and SHA-256 caching) are **VERIFIED** via deterministic HTTP mocking in `tests/ai-and-security.test.ts`.
- **Interactive Chrome DevTools Browser Automation (`BLOCKED — Remote Debugging Disabled`):** Local Chrome did not have `chrome://inspect/#remote-debugging` enabled during this session; route rendering, landmarks, and security headers were verified directly against `next start` over HTTP.
