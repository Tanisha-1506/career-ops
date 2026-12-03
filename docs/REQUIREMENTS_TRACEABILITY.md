# CareerOps 2.0 — Competition Requirements Traceability Matrix (`docs/REQUIREMENTS_TRACEABILITY.md`)

**Competition:** PromptWars — Hack2skill  
**Vertical:** AI-Powered Career OS (*From career confusion to career clarity*)  
**Primary Persona (User Confirmed):** Class 10 student exploring stream & career choices without premature lock-in (plus Intermediate, Undergraduate, Final-Year, and Early-Career stages).

## 1. Mandatory Competition Rules & Submission Constraints

| Competition Rule | Implementation / Control | Source File(s) | Verification Status |
| :--- | :--- | :--- | :--- |
| Public GitHub repository | Remote `https://github.com/Tanisha-1506/career-ops.git` | `.git/config` | **VERIFIED** |
| Single branch (`main` only) | Enforced locally & in GitHub Actions CI (`BRANCH_COUNT -eq 1`) | `.github/workflows/ci.yml` | **VERIFIED** |
| Repository size `< 10 MB` (`< 8 MB` safety target) | Tracked source `< 0.65 MB`, `.git` `< 0.25 MB`, `.gitignore` excludes `node_modules`, `.next`, `.cache` | `.gitignore`, `.github/workflows/ci.yml` | **VERIFIED (`< 1 MB`)** |
| Zero committed secrets or binaries | `GEMINI_API_KEY` read only from server `process.env`; automated secret scan in CI | `src/lib/ai/gemini-client.ts`, `.env.example` | **VERIFIED** |
| Maximum 2 submission attempts | Documented discrepancy (inline rules: 2 attempts vs Google Doc: 3 attempts); enforcing stricter 2-attempt cap; zero auto-submission | `docs/CONTEXT.md`, `README.md` | **VERIFIED** |
| Complete README & documentation | Vertical, persona, logic, hybrid architecture, setup, security, a11y, assumptions & limitations | `README.md`, `SECURITY.md`, `docs/*` | **VERIFIED** |

---

## 2. Official Evaluation Focus Areas & Feature Traceability

| Evaluation Area / Requirement | Implemented Feature | Source File(s) | Automated Test Case(s) | Status |
| :--- | :--- | :--- | :--- | :--- |
| **1. Problem Statement Alignment** (Smart dynamic assistant & logical context-driven decisions) | Persistent **Career Digital Twin v2**, **4-step Progressive Assessment** (`0`–`45`h/wk, undecided support, blocked exam dates), **Deterministic Knowledge Engine** (`10` primary-source pathways), **Scenario Lab** what-if simulator, and **5-capability Gemini Orchestrator** | `src/lib/domain/intelligence.ts`, `src/lib/domain/scenario-lab.ts`, `src/lib/knowledge/career-kb.ts`, `src/lib/ai/orchestrator.ts` | `career-ops.test.ts` #1, #2, #7, #8, #10 | **VERIFIED** |
| **Class 10 Primary Persona & Multi-Stage Lifecycle** | Default showcase persona **Ananya (Class 10 Explorer)** comparing MPC, BiPC, Commerce, Design/Humanities & Vocational tracks with `isExploratoryFraming: true` + UG Engineering & Commerce presets | `src/lib/domain/demo-profiles.ts`, `src/lib/domain/career-engine.ts` | `career-ops.test.ts` #1, #2 | **VERIFIED** |
| **2. Code Quality** (Structure, readability, strict types, zero lint errors) | Strict TypeScript (`noEmit`), ESLint (`next/core-web-vitals` + `next/typescript`), modular separation (`domain/`, `knowledge/`, `ai/`, `db/`, `security/`, `validation/`) | `tsconfig.json`, `.eslintrc.json`, `src/types/career-ops.ts` | `npm run typecheck`, `npm run lint` | **VERIFIED** |
| **Strict Roadmap DAG & Human-in-the-Loop Revisions** | 3-color DFS cycle detection, unknown prerequisite & duplicate ID rejection, prerequisite lock/unlock, `RoadmapRevisionProposal` diff inspection, version history (`v1.0` → `v2.0`), `0`h/wk exam pauses | `src/lib/domain/roadmap-validator.ts`, `src/lib/domain/career-engine.ts`, `src/app/roadmap/page.tsx` | `career-ops.test.ts` #3, #4, #6 | **VERIFIED** |
| **Realistic Weekly Scheduling & Calendar Export** | Priority-ranked (`high` > `medium` > `low`) task packing within `weeklyHoursAvailable`, explicit Sprint Part 1 split (no silent truncation), `0`h/wk study pause, RFC 5545 `.ics` download skipping `unavailableDates` | `src/lib/domain/weekly-scheduler.ts`, `src/app/dashboard/page.tsx` | `career-ops.test.ts` #5, #10 | **VERIFIED** |
| **3. Security** (Safe & responsible implementation) | Server-only `GEMINI_API_KEY`, HTTP security headers (`CSP`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`), bounded rate limiter (2,000-key cap), NFKC/zero-width/bidi/delimiter prompt-injection filter, HTTPS-only SSRF-safe URL verifier | `next.config.mjs`, `src/lib/security/guardrails.ts`, `SECURITY.md` | `ai-and-security.test.ts` #1, #2, #3 + HTTP header check | **VERIFIED** |
| **4. Efficiency** (Optimal resource utilization) | Zero external DB/ORM bloat, IndexedDB v2 local twin with quarantine salvage, 60s SHA-256 Gemini response deduplication cache, 5-min `/v1beta/models` cache, token usage telemetry | `src/lib/ai/gemini-client.ts`, `src/lib/db/twin-store.ts` | `ai-and-security.test.ts` #4, #5; `career-ops.test.ts` #9 | **VERIFIED** |
| **5. Testing** (Functional correctness & mocked AI edge cases) | 15 unit/integration/security tests via `tsc` + Node 22 `node:test` with `--experimental-test-coverage` covering DAG cycles, `0`h pauses, corrupted DB salvage, SSRF/injection vectors, and mocked Gemini 401/429/empty-model/retry recovery | `tests/career-ops.test.ts`, `tests/ai-and-security.test.ts`, `tests/run-tests.mjs` | `npm run test:coverage` (15/15 PASS) | **VERIFIED** |
| **6. Accessibility (WCAG 2.2 AA)** | Warm Off-White (`#F8F9FA`) / Slate Blue (`#2B4C7E`) / Muted Sage (`#E6F0F2`) / Warm Amber (`#E07A5F` + `#111827` dark ink = `5.9:1` contrast) 60-30-10 palette, Skip-to-main-content link, Escape-closing `role="dialog"` mobile drawer, `<fieldset>`/`<legend>`, `aria-pressed` chips, Interactive vs Accessible List roadmap view, `prefers-reduced-motion` | `src/app/globals.css`, `src/components/app-shell.tsx`, `src/app/onboarding/page.tsx`, `src/app/roadmap/page.tsx` | Production HTML & ARIA inspection | **VERIFIED** |
| **Live Gemini Cloud Execution** | Dynamic `/v1beta/models` verification + JSON schema generation | `src/lib/ai/gemini-client.ts`, `src/app/api/ai/*` | Mocked HTTP verified (`ai-and-security.test.ts` #4, #5); live cloud call gated on user `GEMINI_API_KEY` | **BLOCKED (Pending `GEMINI_API_KEY`)** |
