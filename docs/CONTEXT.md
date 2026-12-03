# Career Ops — Project Context & Handoff

**Last updated:** 2026-12-03 22:36 IST
**Product:** Career Ops — *Your future. One step ahead.* (personal AI career operating system)
**Competition:** PromptWars × Referral Community (Hack2Skill), ACE Engineering College, Hyderabad
**Submission deadline:** Thursday 3 Dec 2026, 10:00 PM IST — **passed**
**Event day:** Friday 4 Dec 2026

Use this file to resume work quickly. Statuses are marked **Verified** (actually run), **Not done**, or **Untested**.

---

## 1. Current status at a glance

| Area | Status | Notes |
| :--- | :--- | :--- |
| Application code | **Verified (local)** | 9 pages, 5 API routes, domain logic, schemas, persistence, and guardrails implemented. |
| Dependencies & Next.js | **Verified (15.5.29)** | Lockfile and `node_modules` synced to Next.js `15.5.29` (CVE-patched) and unused `vitest` removed. |
| TypeScript check | **Verified** | `npm run typecheck`: 0 errors. |
| Production build | **Verified on Next 15.5.29** | `npm run build`: 17/17 routes compiled cleanly. |
| Unit & security tests | **Verified** | `npm test` (`node --test tests/run-tests.mjs`): 8 passed, 0 failed. |
| Local HTTP probe | **Verified** | All 9 UI pages return 200; `/api/ai/status` returns 200; invalid payloads return 400 on all 4 POST routes. |
| Live Gemini calls | **Untested** | No `GEMINI_API_KEY` is configured anywhere, so no real AI call has run yet. |
| Git (local) | **Verified** | Clean working tree on branch `main`, no remote configured yet. |
| Public GitHub repo | **Not done** | Remote repository still needs to be created and pushed. |
| Vercel deployment | **Not done** | Project `career-ops` (`prj_inr6BE8v0mPwqT0shDQR6q1IkBxP`) exists on Hobby plan with no deployment yet. |

---

## 2. Environment facts (verified)

- **OS / shell:** Windows, PowerShell 5.1.
- **Workspace:** `c:\Users\gundu\OneDrive\Desktop\prompt wars`
- **Node.js:** not installed globally. Portable Node v22.14.0 and npm 10.9.2 live at:
  `C:\Users\gundu\.gemini\antigravity\brain\8780cdee-09f6-40ec-9ee0-9b5983d85f31\scratch\node-v22.14.0-win-x64`
- **Git:** 2.54, user `Tanisha-1506` / `tanisha156g@gmail.com`, Git Credential Manager. GitHub Desktop is installed. The `gh` CLI is not.
- **Vercel:** Project `career-ops` (`prj_inr6BE8v0mPwqT0shDQR6q1IkBxP`) under `gundutanisha1@gmail.com` (`team_aJQkUcsZTYKDU3CFW7vkaOzm`, Hobby free plan), framework `nextjs`, deployment protection off, no Git repo connected yet.
- **Windows Application Control** blocks unsigned native `.node` addons under OneDrive/Desktop (which blocked Vitest's Rollup binary), so tests run via `tsc` + Node's built-in `node:test`.

---

## 3. Architecture summary

A Next.js 15 (App Router) + TypeScript monolith with Tailwind, Zod, `idb` (IndexedDB), and Lucide icons.

```
src/app/                    pages: / onboarding dashboard discover roadmap opportunities mentor profile settings
src/app/api/ai/             status · discover · roadmap · opportunities · mentor (server-only)
src/components/             app-shell.tsx, providers/career-ops-provider.tsx
src/lib/ai/                 gemini-client.ts (REST v1beta, model discovery, JSON mode, retry, search grounding)
                            orchestrator.ts  (Career Analyst, Roadmap Architect, Plan Reviewer,
                                              Opportunity Analyst, Career Coach)
src/lib/domain/             career-engine.ts (locks, progress, hour caps, eligibility, approvals)
                            opportunities-catalog.ts (official portals + 1 labelled demo sample)
                            demo-profiles.ts (2nd-yr engineering demo, synthetic test profiles, offline fixtures)
src/lib/db/twin-store.ts    IndexedDB Career Digital Twin (memory fallback for Node/SSR)
src/lib/security/           guardrails.ts (rate limit, payload cap, prompt-injection filter, URL check)
src/lib/validation/         schemas.ts (Zod schemas for all inputs, state, and AI outputs)
tests/                      career-ops.test.ts + run-tests.mjs (node:test runner)
```

---

## 4. Remaining external / credential-gated tasks

1. **Publish to GitHub:** In GitHub Desktop, choose **Add Existing Repository**, pick `c:\Users\gundu\OneDrive\Desktop\prompt wars`, and **Publish** as **Public** (or create `Tanisha-1506/career-ops` on GitHub and run `git remote add origin https://github.com/Tanisha-1506/career-ops.git; git push -u origin main`).
2. **Deploy on Vercel:** Open `career-ops` in Vercel -> **Settings → Git** -> connect the GitHub repo -> add `GEMINI_API_KEY` (free from https://aistudio.google.com/apikey), `ENABLE_GEMINI_SEARCH_GROUNDING=true`, `AI_RATE_LIMIT_RPM=20` -> **Deploy**.
3. **Verify live site:** Open the Vercel URL in an incognito window, confirm `/settings` reports `Verified`, and walk through `docs/DEMO_SCRIPT.md`.
4. **Update `docs/TEST_REPORT.md`** with live Gemini & deployed URL verification results once run, and check with Hack2Skill organisers regarding late submission/edit acceptance.

---

## 5. How to run locally

```powershell
$env:PATH = "C:\Users\gundu\.gemini\antigravity\brain\8780cdee-09f6-40ec-9ee0-9b5983d85f31\scratch\node-v22.14.0-win-x64;" + $env:PATH
copy .env.example .env.local   # then set GEMINI_API_KEY in .env.local
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run dev                # http://localhost:3000
```
