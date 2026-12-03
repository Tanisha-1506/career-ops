# Career Ops — Verification & Test Report (`docs/TEST_REPORT.md`)

**Executed At:** 2026-12-03T22:35:47+05:30 (IST)  
**Runtime:** Node.js v22.14.0 LTS · npm 10.9.2 · Next.js 15.5.29 · Windows x64

## 1. Automated Verification Summary

| Verification Suite | Command | Result | Details |
| :--- | :--- | :--- | :--- |
| TypeScript Compilation | `npm run typecheck` (`tsc --noEmit`) | **PASS** | 0 errors across all strict-mode server, domain, and React files. |
| Production Bundle Build | `npm run build` (`next build`) | **PASS** | Compiled in 16.6s; 17/17 static & dynamic routes compiled cleanly on Next.js 15.5.29. |
| Unit & Security Suite | `npm test` (`node --test tests/run-tests.mjs`) | **PASS (8/8)** | 8 passed, 0 failed in 4.3s using `tsc` + Node.js 22 native `node:test`. |
| Production HTTP Probe | `next start` + HTTP checks | **PASS** | All 9 UI routes (`/`, `/dashboard`, `/discover`, `/roadmap`, `/opportunities`, `/mentor`, `/onboarding`, `/profile`, `/settings`) returned `HTTP 200`; `/api/ai/status` returned `HTTP 200`; invalid inputs on all 4 POST routes (`/api/ai/discover`, `/api/ai/roadmap`, `/api/ai/opportunities`, `/api/ai/mentor`) returned `HTTP 400`. |

## 2. Executed Feature & Persona Test Matrix

| Test Case (Section 20) | Status | Verification Evidence |
| :--- | :--- | :--- |
| Core deterministic business rules (progress %, milestone locks) | **PASS** | `tests/career-ops.test.ts` Test #3 verifies locked tasks reject completion and completing Milestone 1 unlocks Milestone 2. |
| Schema validation & malformed AI output rejection | **PASS** | `tests/career-ops.test.ts` Test #8 + `HTTP 400` across all 4 AI POST endpoints. |
| Student profile persistence & session isolation | **PASS** | `tests/career-ops.test.ts` Test #7 verifies isolated `profileId` records and profile deletion. |
| Younger student (Class 10) exploratory framing | **PASS** | `tests/career-ops.test.ts` Test #1 verifies `isExploratoryFraming = true` and non-aptitude heuristic disclaimers. |
| College student selecting career & revising plan | **PASS** | `tests/career-ops.test.ts` Test #5 verifies `v1.0 -> v2.0` promotion on approval, `v1.0` archived in `roadmapVersions`, and completed tasks preserved. |
| Non-technology student (Commerce / Finance / Policy) | **PASS** | `tests/career-ops.test.ts` Test #2 verifies non-CS domain recommendations (`commerce_finance`, `business_management`, `law_policy`). |
| Weekly time constraints (`allocatedHoursTotal <= budget`) | **PASS** | `tests/career-ops.test.ts` Test #4 verifies strict budget cap at `6h/week`. |
| Opportunity source labelling & unknown eligibility | **PASS** | `tests/career-ops.test.ts` Test #6 verifies `unknown` eligibility stays `"unknown"` and demo fixtures carry `curated_demo_sample`. |
| Missing API credentials, rate limits & prompt injection | **PASS** | `tests/career-ops.test.ts` Test #8 + `POST /api/ai/discover -> HTTP 503` when `GEMINI_API_KEY` is unset. |
| Live Gemini API calls (`GEMINI_API_KEY`) | **BLOCKED (Pending Key)** | `GEMINI_API_KEY` is not configured in host environment variables or `.env.local`. Ready to run immediately once populated. |
| Public GitHub & Hosting URL verification | **PENDING USER ACTION** | Local Git repository prepared and scanned for secrets; Vercel project `career-ops` (`prj_inr6BE8v0mPwqT0shDQR6q1IkBxP`) provisioned; awaiting GitHub push & Vercel deploy. |
