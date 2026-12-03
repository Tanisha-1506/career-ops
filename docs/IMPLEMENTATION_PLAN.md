# CareerOps 2.0 — Implementation Plan & Completed Milestones (`docs/IMPLEMENTATION_PLAN.md`)

## Phase 1: Read-Only Audit & Defect Reproduction (Completed)
- [x] Audited repository structure, size (`< 0.7 MB`), branch (`main`), live deployment (`https://career-ops-jakx.vercel.app/`), and competition rules (`< 10 MB`, single branch, max 2 attempts).
- [x] Identified and catalogued 11 concrete engineering gaps across DAG validation, weekly task truncation, `0h/week` study pauses, unverified fallback model string, URL SSRF checks, prompt-injection delimiter stripping, and WCAG contrast.

## Phase 2: Domain Engine, DAG Validator, Scheduler, Scenario Lab & Knowledge Base (Completed)
- [x] Implemented `src/lib/domain/roadmap-validator.ts` (3-color DFS cycle detection, duplicate ID & unknown prerequisite rejection).
- [x] Upgraded `src/lib/domain/career-engine.ts` (`0` remaining weeks when complete, `0h/week` pause support, missing prerequisite lookup, context-mismatch alerts).
- [x] Implemented `src/lib/domain/weekly-scheduler.ts` (priority sorting, Sprint Part 1 split, `0h/week` pause, RFC 5545 `.ics` export skipping `unavailableDates`).
- [x] Implemented `src/lib/domain/scenario-lab.ts` (counterfactual schedule, pause, budget, and career-switch simulator).
- [x] Created `src/lib/knowledge/career-kb.ts` (10 primary-source pathways across Class 10 streams & college domains) and `src/lib/domain/intelligence.ts` (Deterministic Offline Intelligence Engine).

## Phase 3: Security, AI Reliability & Digital Twin v2 Hardening (Completed)
- [x] Added CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, and `Permissions-Policy` in `next.config.mjs` + `SECURITY.md`.
- [x] Hardened `src/lib/security/guardrails.ts` (2,000-key rate-limit cap, NFKC/zero-width/bidi/delimiter prompt-injection filter, HTTPS-only private-IP-blocking URL validator).
- [x] Hardened `src/lib/ai/gemini-client.ts` & `orchestrator.ts` (`NO_VERIFIED_MODEL` enforcement, 60s SHA-256 response cache, token telemetry, `DAGValidatedRoadmapAISchema` retry guard).
- [x] Upgraded `src/lib/db/twin-store.ts` to IndexedDB v2 with `quarantine` store and `migrateAndRecoverTwin()`.

## Phase 4: 60-30-10 Accessible UI & Class 10 Primary Persona (Completed)
- [x] Applied user-confirmed `#F8F9FA` / `#2B4C7E` / `#E6F0F2` / `#4A6FA5` / `#E07A5F` palette with zero-FOUC theme script and Obsidian Dark toggle.
- [x] Promoted **Ananya (Class 10 Explorer)** as primary demo persona alongside 2nd-Year Engineering and Commerce presets.
- [x] Upgraded all 10 routes (`/`, `/onboarding`, `/dashboard`, `/discover`, `/roadmap`, `/scenarios`, `/opportunities`, `/mentor`, `/profile`, `/settings`) for WCAG 2.2 AA accessibility.

## Phase 5: Automated Quality Gates, Coverage & Documentation (Completed)
- [x] Configured `.eslintrc.json`, `.github/workflows/ci.yml`, `npm run lint`, and `npm run test:coverage`.
- [x] Expanded automated tests to 15 suites/cases (`93.11%` line coverage, `100%` pass) and verified production Next.js build & HTTP headers.
