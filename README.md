# Career Ops

> **Your future. One step ahead.**  
> Personal AI Career Operating System — Built for **PromptWars × Referral Community (Hack2Skill)** at ACE Engineering College, Hyderabad.

---

## 1. Problem Statement & Mission
Students across Class 10, Intermediate, Undergraduate, and Early-Career stages face fragmented advice, static pseudo-scientific career tests, generic chatbots that forget their context, and rigid study plans that collapse as soon as semester exams or personal constraints shift.

**Career Ops** transforms career confusion into a persistent, adaptive, and verifiable execution journey powered by a **Career Digital Twin**, **Google Gemini structured reasoning**, **deterministic prerequisite & budget logic**, **human-approved roadmap revisions**, and **provenance-verified opportunities**.

---

## 2. Core Modules

| Module | Capabilities |
| :--- | :--- |
| **1. Career Discovery** (`/onboarding`, `/discover`) | 12-dimension career-relevant assessment (supporting undecided inputs), optional non-repetitive AI follow-up clarification, 3–5 multi-domain pathways with heuristic alignment factors (never fabricated aptitude scores), side-by-side comparison, and exploratory framing for Class 10/Intermediate students. |
| **2. Career Digital Twin** (`/profile`, `src/lib/db/twin-store.ts`) | Persistent IndexedDB student record storing profile context, skill confidence matrix, recommendations, active roadmap, archived roadmap versions, revision proposals, weekly plans, and full chronological progress history—with JSON export/import and one-click data wipe. |
| **3. Adaptive Career Roadmap** (`/roadmap`) | Phased milestones with actionable tasks, deterministic prerequisite locking/unlocking, skill confidence upgrades on milestone completion, circumstance/hour updates, inspectable AI revision diffs (`RoadmapRevisionProposal`), explicit student approval/rejection, and version history. |
| **4. Opportunity Radar** (`/opportunities`) | Curated official portals across Tech, Science, Medicine, Finance, Policy, Design, and Vocational tracks + optional Gemini Google Search grounding, explicit provenance badges (`Verified Official Portal`, `Live Search Grounded`, `Curated Demonstration Sample`), deterministic eligibility filtering (`eligible`, `ineligible`, `unknown`), and approval-gated preparation task proposals. |
| **5. Personal AI Career Agent** (`/dashboard`, `/mentor`) | Central server-side orchestrator routing across 5 specialised functions (*Career Analyst*, *Roadmap Architect*, *Plan Reviewer*, *Opportunity Analyst*, *Career Coach*), generating weekly action plans strictly capped to stated study hours and grounded mentor guidance. |

---

## 3. Tech Stack & Architecture
- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript (Strict Mode)
- **Styling & UX:** Tailwind CSS with custom accessible Obsidian Dark (`#09090B` / `#18181B` / `#8B5CF6` / `#F4F4F5` / `#10B981`) & Daylight themes
- **AI Engine:** Server-only Google Gemini REST `v1beta` client (`src/lib/ai/gemini-client.ts`) with dynamic `/v1beta/models` verification, JSON mode, bounded retry, and optional Google Search grounding
- **Validation & Security:** Zod input/output schemas, sliding-window API rate limiting, request size caps, safe URL verification, and prompt-injection sanitisation
- **Persistence:** Browser IndexedDB (`idb`) with isolated multi-profile / guest / demonstration namespaces
- **Testing:** TypeScript (`tsc`) + Node.js native test runner (`node:test`) deterministic & security suite

---

## 4. Quick Start (Local Development)

### Prerequisites
- Node.js 20+ LTS and npm 10+
- Free Google AI Studio Gemini API key ([aistudio.google.com/apikey](https://aistudio.google.com/apikey))

### Installation
```bash
npm install
cp .env.example .env.local
```
Edit `.env.local` and set your server-side API key:
```env
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
ENABLE_GEMINI_SEARCH_GROUNDING=true
AI_RATE_LIMIT_RPM=20
```

### Run & Verify
```bash
npm run typecheck   # Strict TypeScript verification
npm test            # Node.js native test runner deterministic & security suite
npm run build       # Production Next.js build
npm run dev         # Start development server at http://localhost:3000
```

> **Honest Offline Demonstration Fallback:** If `GEMINI_API_KEY` is not configured, Career Ops explicitly reports `AI Key Missing` and allows intentional testing via clearly badged **Offline Demonstration Fixtures**—never disguising offline fixtures as live Gemini responses.

---

## 5. Live Demonstration Flow (Single Student Journey)
Click **"Load Labelled Demo Student (2nd-Yr Eng)"** on the landing page to walk through Aarav's 12-step journey (2nd-year engineering student, basic Python, enjoys math & technology, 10h/week, ₹0 free budget, no portfolio). Full step-by-step presenter notes are in [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md).

---

## 6. Project Documentation Index
- [`AGENTS.md`](AGENTS.md) — Central AI orchestrator & non-negotiable guardrails
- [`docs/CONTEXT.md`](docs/CONTEXT.md) — Verified environment & timeline context
- [`docs/PRODUCT_SPEC.md`](docs/PRODUCT_SPEC.md) — Product scope & lifecycle coverage
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Modular monolith architecture & data flow
- [`docs/AI_DESIGN.md`](docs/AI_DESIGN.md) — Hybrid deterministic/AI split & validation
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — Architectural decision records (ADRs)
- [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md) — Phased plan & acceptance criteria
- [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md) — Executed verification & test results
- [`docs/DEMO_SCRIPT.md`](docs/DEMO_SCRIPT.md) — 12-step competition demo script
- [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) — Production build & free-tier deployment guide

---

## 7. Known Limitations & Responsible AI Notice
- **Browser-Local Storage:** Without external cloud database credentials, the Career Digital Twin persists locally inside the current browser's IndexedDB (with manual JSON export/import across devices).
- **No Automated External Submissions:** Career Ops intentionally never submits scholarship, internship, or hackathon applications automatically.
- **Human Judgement Advisory:** Career Ops provides structured decision support and heuristic alignment—major academic and career decisions should involve informed human judgement alongside educators, mentors, and family.
