# Forge

> **Your future. One step ahead.**  
> Personal AI Career Operating System — Built for **PromptWars × Referral Community (Hack2skill)**  
> **Vertical:** AI-Powered Career OS (*From career confusion to career clarity*)  
> **Live Deployment:** https://career-ops-jakx.vercel.app/ · **Repository:** https://github.com/Tanisha-1506/career-ops

---

## 1. Selected Vertical, Target Persona & Problem Statement

### Selected Challenge Vertical
**AI-Powered Career OS** — transforming student uncertainty into a persistent, context-aware, explainable, and continuously adapting career execution journey.

### Primary Showcase Persona & Multi-Stage Coverage
- **Primary Persona (Class 10 Explorer — Ananya):** A Class 10 student in Hyderabad balancing board exams (`6h/week`, `₹0` free-only budget) while exploring post-Class 10 stream pathways (**MPC/PCM**, **BiPC/PCB**, **Commerce MEC/CEC**, **Humanities/Design/Law**, and **NSQF Vocational tracks**) without premature life-lock or pseudo-scientific aptitude scores.
- **Full Student Lifecycle Support:** Also supports **Intermediate / Class 12 / Diploma**, **Undergraduate (Years 1–3)**, **Final-Year**, and **Early-Career** learners across **all 10 career domains** (*Technology, Engineering, Healthcare/Medicine, Business/Management, Commerce/Finance, Law/Policy, Science/Research, Design/Creative, Arts/Humanities, Vocational/Skilled*).

### Core Problem Solved
Students face four recurring failures in existing tools:
1. **Static pseudo-aptitude quizzes** that output arbitrary percentages (`"87% suited"`) and lock younger students into rigid tracks.
2. **Stateless chatbots** that forget constraints, completed work, and budget limits across sessions.
3. **Broken study schedules** that silently overbook students or collapse during board/semester exam pauses (`0h/week`).
4. **Unverified opportunity lists** that mix expired deadlines, unlabelled sample data, and ineligible programs.

---

## 2. Approach & Core System Capabilities

| Module | Route | Key Capabilities |
| :--- | :--- | :--- |
| **1. Progressive Assessment** | `/onboarding` | 4-step accessible wizard (`Stage & Academics` → `Interests & Strengths` → `Goals & Pace` → `Review & Clarify`), supporting `undecided` answers, `0`–`45h/week` availability, blocked exam dates (`YYYY-MM-DD`), incremental **Save Progress**, and optional AI clarification questions. |
| **2. Career Discovery** | `/discover` | 3–5 multi-domain pathways grounded in the **Verified Career Knowledge Base** (`src/lib/knowledge/career-kb.ts`) or live Gemini synthesis, heuristic alignment factors with explicit non-aptitude disclaimers, side-by-side comparison, primary official curriculum links, and automatic exploratory framing for Class 10/Intermediate students. |
| **3. Adaptive DAG Roadmap** | `/roadmap` | Strictly validated Directed Acyclic Graph (`validateRoadmapGraph`: 3-color DFS cycle detection, unknown-prerequisite & duplicate-ID rejection), Interactive + Accessible List views, *"Why is this locked?"* prerequisite banners, milestone-verified competency upgrades, `0h/week` exam pauses, human-approved `RoadmapRevisionProposal` diffs, and archived version history (`v1.0` → `v2.0`). |
| **4. What-If Scenario Lab** | `/scenarios` | Non-destructive deterministic simulator testing study-hour reductions, multi-week board/semester exam pauses, budget shifts, opportunity prep overhead, and alternative career switches (calculating reusable skill overlap) before proposing a roadmap revision. |
| **5. Command Centre & Planner** | `/dashboard` | Answers four student questions at a glance (*Current Focus, Next Single Action, Why It Matters, Progress & Pace*), packs weekly tasks by priority (`high` > `medium` > `low`) without silent task truncation, detects context mismatches, and exports **RFC 5545 `.ics` calendars** skipping blocked exam dates. |
| **6. Opportunity Radar** | `/opportunities` | Distinguishes `Recurring Program`, `Official Directory`, and `Demo Sample` records across NCERT, DST INSPIRE, NSP, AICTE, GSoC, Kaggle, Design, Law & Skill India, enforces deterministic eligibility (`eligible` / `ineligible` / `unknown`), and evaluates readiness both live and offline. |
| **7. Context-Grounded Mentor** | `/mentor` | Routes student questions across 5 specialised roles (*Career Analyst, Roadmap Architect, Plan Reviewer, Opportunity Analyst, Career Coach*) grounded in the student's live Digital Twin, with transparent offline deterministic fallback when `GEMINI_API_KEY` is absent. |
| **8. Career Digital Twin v2 & Resume Studio** | `/profile`, `/settings` | Local IndexedDB v2 store (`forge-digital-twin-db`) separating **Milestone-Demonstrated Competencies** from **Self-Reported Skills**, stage-adaptive **Resume & Scholarship CV Builder** (syncing completed roadmap milestones into verified proof-of-work bullets, ATS/opportunity keyword scoring, Print-to-PDF, `.md`, `.txt` & Clipboard exports), corruption quarantine salvage, and JSON I/O. |

---

## 3. Hybrid Deterministic + AI Decision Logic

Forge strictly separates **open-ended synthesis** from **invariant state & mathematical authority**:

- **Deterministic Engine Authority (`src/lib/domain/*`):**
  - Roadmap DAG integrity (`validateRoadmapGraph` — cycle, self-loop, phase-order, and missing-prerequisite rejection).
  - Milestone locking/unlocking, completion percentages, remaining hours, and `0` remaining weeks on completion (`career-engine.ts`).
  - Weekly study budget packing, explicit Sprint Part 1 splitting, `0h/week` exam pause state, and `.ics` calendar generation (`weekly-scheduler.ts`).
  - Non-destructive counterfactual timeline & skill-overlap simulation (`scenario-lab.ts`).
  - Exploratory framing enforcement for `class_10` and `intermediate` learners (`enforceStageFraming`).
  - Opportunity eligibility evaluation (`eligible` / `ineligible` / `unknown` — never guessing unknown rules).
  - Genuine **Deterministic Offline Intelligence Engine** (`intelligence.ts` + `career-kb.ts`) so the full OS works honestly even when `GEMINI_API_KEY` is unconfigured (`sourceMode: "deterministic_offline"`).
- **Server-Only Gemini AI Orchestration (`src/lib/ai/*`):**
  - Dynamically verifies accessible `generateContent` models via `GET /v1beta/models` (throws `NO_VERIFIED_MODEL` if empty—never substitutes an unverified model string).
  - Requests `application/json`, validates outputs against strict Zod + `.superRefine(validateRoadmapGraph)` schemas, and performs at most 1 bounded retry with validation feedback.
  - Deduplicates identical prompts for 60 seconds via SHA-256 response caching and records token telemetry.

---

## 4. Technical Architecture

```text
forge/
├── src/
│   ├── app/
│   │   ├── api/ai/{status,discover,roadmap,opportunities,mentor}/route.ts
│   │   ├── {onboarding,dashboard,discover,roadmap,scenarios,opportunities,mentor,profile,settings}/page.tsx
│   │   ├── globals.css                 # 60-30-10 accessible palette & focus/reduced-motion tokens
│   │   ├── layout.tsx                  # Pre-paint zero-FOUC theme script & AppShell wrapper
│   │   └── page.tsx                    # Landing page with Class 10 / UG / Commerce demo presets
│   ├── components/
│   │   ├── app-shell.tsx               # Skip link, Escape-closing ARIA dialog drawer, status badge
│   │   └── providers/forge-provider.tsx
│   ├── lib/
│   │   ├── ai/{gemini-client.ts,orchestrator.ts}
│   │   ├── db/twin-store.ts            # IndexedDB v2 + v1->v2 migration + corruption quarantine
│   │   ├── domain/{career-engine.ts,roadmap-validator.ts,weekly-scheduler.ts,scenario-lab.ts,intelligence.ts,opportunities-catalog.ts,demo-profiles.ts}
│   │   ├── knowledge/career-kb.ts      # 10 primary-source verified pathways & validator
│   │   ├── security/guardrails.ts      # Bounded rate limiter, NFKC/bidi/tag sanitizer, SSRF-safe URL verifier
│   │   └── validation/schemas.ts       # Strict Zod schemas
│   └── types/forge.ts
├── tests/
│   ├── forge.test.ts                   # 10 deterministic domain, DAG, scheduler, KB & DB tests
│   ├── ai-and-security.test.ts         # 5 security guardrail & mocked Gemini client tests
│   └── run-tests.mjs                   # TypeScript + Node 22 native test runner
├── docs/                               # Architecture, AI design, traceability, test report & demo script
├── SECURITY.md                         # Threat model, headers, privacy & rate-limit disclosure
└── THIRD_PARTY_NOTICES.md              # Open-source dependency inventory
```

---

## 5. Accessibility (WCAG 2.2 AA) & Visual Design System

Forge uses a calm, low-eye-strain **60-30-10 Warm Daylight** default theme (with an accessible Obsidian Dark toggle):
- **60% Background:** Warm Off-White `#F8F9FA` (`#FFFFFF` elevated cards) reducing eye strain during assessments and roadmaps.
- **Primary Brand:** Calm Slate Blue `#2B4C7E` (`> 8.3:1` contrast against `#F8F9FA`).
- **30% Secondary UI:** Muted Sage `#E6F0F2` surfaces & Soft Indigo `#4A6FA5` badges/progress accents.
- **10% Accent / CTA:** Warm Amber `#E07A5F` paired with dark `#111827` button ink (`5.9:1` WCAG AA contrast; `#A64128` for small accent text on light backgrounds).
- **Inclusive Navigation & Controls:** Keyboard **Skip to main content** link, Escape-closing mobile navigation drawer (`role="dialog"` + `aria-modal="true"`), `<fieldset>`/`<legend>` form groups, `aria-pressed` selection chips, **Accessible List View** toggle on roadmaps, `prefers-reduced-motion` support, and 320px wrap-safe mobile headers.

---

## 6. Security & Responsible AI Controls

Detailed in [`SECURITY.md`](SECURITY.md):
- **Server-Side Credential Isolation:** `GEMINI_API_KEY` is read exclusively in `src/lib/ai/gemini-client.ts`; zero `NEXT_PUBLIC_*` secrets exist.
- **HTTP Security Headers (`next.config.mjs`):** `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.
- **Prompt-Injection & Delimiter Hardening:** `sanitizeUntrustedText()` applies NFKC normalization, strips zero-width/bidi override characters, strips `</UNTRUSTED_STUDENT_DATA>` breakout tags, and neutralizes role headers (`System:`, `Developer:`).
- **SSRF-Safe External Links:** `isSafeExternalUrl()` enforces `https:`, blocks embedded credentials, and blocks `localhost`, RFC1918 private IPs, IPv6 local addresses, and `169.254.169.254` metadata endpoints.
- **Bounded Rate Limiting:** Sliding-window per-client limiter with a 2,000-key cap and automatic stale-key pruning.

---

## 7. Reproducible Local Setup & Verification

### Prerequisites
- **Node.js 20+ LTS** (verified on Node.js `v22.14.0`) and **npm 10+**
- Optional: Free Google AI Studio API key ([aistudio.google.com/apikey](https://aistudio.google.com/apikey)) for live Gemini synthesis (all deterministic features work offline without a key).

### Installation & Configuration
```bash
git clone https://github.com/Tanisha-1506/career-ops.git
cd career-ops
npm install
cp .env.example .env.local
```

Optional `.env.local` variables:
```env
GEMINI_API_KEY=your_google_ai_studio_key_here
GEMINI_MODEL=gemini-2.5-flash
ENABLE_GEMINI_SEARCH_GROUNDING=true
AI_RATE_LIMIT_RPM=20
```

### Verification Commands
```bash
npm run typecheck       # Strict TypeScript compilation check (tsc --noEmit)
npm run lint            # ESLint Core Web Vitals + TypeScript check
npm test                # 15-test deterministic, DAG, security & mocked AI suite
npm run test:coverage   # Node 22 coverage report (>93% line coverage)
npm run build           # Production Next.js build
npm run dev             # Start local server at http://localhost:3000
```

---

## 8. Assumptions, Limitations & Competition Disclosures

1. **Browser-Local Digital Twin Persistence:** To preserve student privacy (especially for Class 10 minors) and operate at ₹0 without external cloud database credentials, Digital Twin profiles persist locally in the browser's IndexedDB (`forge-digital-twin-db`), with JSON export/import for cross-device portability.
2. **In-Memory Serverless Rate Limiting:** Rate limiting in `guardrails.ts` is per Node.js process instance; multi-region distributed enforcement would require an external KV/Redis adapter.
3. **Optional Live Gemini Key:** When `GEMINI_API_KEY` is not set in `.env.local` or Vercel Environment Variables, `/api/ai/status` honestly reports `configured: false` and the UI runs on the clearly badged **Deterministic Offline Engine**—never disguising deterministic outputs as live LLM calls.
4. **No Automated External Submissions:** Forge never auto-submits scholarship, exam, or internship forms on a student's behalf.
5. **Competition Attempt Limit Note:** While the general Google Doc submission guide mentions three attempts, the event-specific PromptWars instructions specify a **maximum of 2 attempts**—this project strictly follows the **2-attempt** limit.

---

## 9. Documentation Index

- [`AGENTS.md`](AGENTS.md) — Orchestrator roles & deterministic authority rules
- [`SECURITY.md`](SECURITY.md) — Threat model, CSP headers, sanitization & minor privacy protections
- [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) — Open-source package & license inventory
- [`docs/REQUIREMENTS_TRACEABILITY.md`](docs/REQUIREMENTS_TRACEABILITY.md) — Competition requirement → file → test matrix
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — System architecture & Mermaid data-flow diagrams
- [`docs/AI_DESIGN.md`](docs/AI_DESIGN.md) — Hybrid deterministic/AI split, DAG validation & caching
- [`docs/PRODUCT_SPEC.md`](docs/PRODUCT_SPEC.md) — Lifecycle personas & module specifications
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — Architectural Decision Records (ADRs)
- [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md) — Live walkthrough featuring Ananya (Class 10 Explorer)
- [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md) — Executed build, lint, test & coverage metrics
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Vercel free-tier deployment & `GEMINI_API_KEY` setup
- [`docs/CONTEXT.md`](docs/CONTEXT.md) — Current verified project state & handoff summary
