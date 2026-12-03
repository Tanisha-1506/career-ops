# Career Ops — Implementation Plan & Acceptance Criteria

**Target Code-Complete:** 21:35 IST, Dec 3, 2026 (reserving 25 minutes for live verification, GitHub push, deployment, and submission buffer before 22:00 IST).

## Phase 1: Environment Verification & Architecture (Completed — 20:21 IST)
- [x] Inspect workspace, Git config, environment variables, and installed CLIs.
- [x] Provision portable Node.js v22.14.0 LTS + npm 10.9.2.
- [x] Establish modular Next.js 15 App Router + TypeScript + Tailwind CSS + Zod + IndexedDB + Node.js `node:test` stack.

## Phase 2: Domain Models, Schemas, Digital Twin & Deterministic Logic
**Acceptance Criteria:**
- Strict Zod schemas (`src/lib/validation/schemas.ts`) for Student Profile, Assessment, Career Recommendations, Roadmaps, Milestones, Tasks, Weekly Plans, Opportunity Matches, Mentor Responses, and Plan Revisions.
- Deterministic business logic (`src/lib/domain/`): progress percentages, prerequisite dependency checking, weekly hour allocation within stated student availability, deterministic eligibility filtering (`eligible` | `ineligible` | `unknown`), and roadmap diff calculation.
- Persistent Career Digital Twin (`src/lib/db/twin-store.ts`) backed by IndexedDB with multi-profile session isolation (Guest, Demo Second-Year Engineering Student, Custom Profiles), inspect/edit/export/delete controls, and clear local-persistence disclosure.

## Phase 3: Server-Side Gemini AI Orchestrator & Specialised Capabilities
**Acceptance Criteria:**
- Server-only Gemini API client (`src/lib/ai/gemini-client.ts`) using `GEMINI_API_KEY` (never exposed to browser), model capability discovery (`/v1beta/models`), timeouts, bounded retry, rate limiting, request size caps, and prompt-injection sanitisation.
- Central Orchestrator (`src/lib/ai/orchestrator.ts`) coordinating 5 specialised prompt-driven functions:
  1. **Career Analyst** (hybrid assessment follow-ups + 3–5 domain-agnostic career pathways with heuristic suitability factors, trade-offs, and uncertainties; exploratory framing for Class 10/younger students).
  2. **Roadmap Architect** (phased roadmap with milestones, tasks, effort hours, dependencies, skill outcomes, completion criteria).
  3. **Plan Reviewer** (generates non-destructive `RoadmapRevisionProposal` when time availability, goals, or constraints change — requires explicit student approval and preserves roadmap version history).
  4. **Opportunity Analyst** (optional live Gemini Google Search grounding when accessible + curated verified/demo catalogue with strict source status badges, untrusted web content handling, readiness checks, and prep-task proposal workflow).
  5. **Career Coach** (context-aware mentor grounded in the student's Digital Twin + weekly mission/action planner).
- Honest fallback: When `GEMINI_API_KEY` is missing or unreachable, endpoints return explicit `AI_UNAVAILABLE` metadata and allow intentional, prominently labelled **Offline Example Mode** — never disguising fixtures as live AI.

## Phase 4: Premium UI & Required Application Pages
**Acceptance Criteria:**
- Accessible Dark (`#09090B` / `#18181B` / `#8B5CF6` / `#F4F4F5` / `#10B981`) and Light theme system with persistent toggle and mobile-responsive navigation.
- All 9 required views implemented with real actions and zero dead buttons:
  1. Landing Page (`/`) with intentional "Load Labelled Demo Student" and "Start Assessment".
  2. Onboarding Assessment (`/onboarding`) with stage-adaptive hybrid structured + optional AI follow-up questions.
  3. Overview / Command Centre (`/dashboard`) with career direction, next best action, weekly plan, milestone progress, and agent insights/pending proposals.
  4. Career Discovery (`/discover`) with pathway cards, side-by-side comparison, heuristic breakdown, and selection.
  5. Adaptive Career Roadmap (`/roadmap`) with phase/milestone expansion, task completion, constraint/time editor, AI revision proposal diff viewer, approval/rejection workflow, and version history.
  6. Opportunity Radar (`/opportunities`) with category/eligibility filters, provenance labels (`Verified Source`, `Live Grounded`, `Curated Demo Sample`), readiness analysis, and "Propose Prep Tasks to Roadmap".
  7. Context-Aware AI Mentor (`/mentor`) with intent routing, Digital Twin context inspector, weekly plan generator, and actionable proposals.
  8. My Profile / Career Digital Twin (`/profile`) with full structured state inspection, skill confidence editor, progress history, and JSON export.
  9. Settings (`/settings`) with theme switch, AI connection diagnostics, profile switcher, and full data reset/delete.

## Phase 5: Verification, Testing & Documentation
**Acceptance Criteria:**
- `npm run typecheck` (`tsc --noEmit`) passes with 0 errors.
- `npm test` (`node --test tests/run-tests.mjs`) executes unit & integration tests covering deterministic business rules, Zod validation, malformed AI output rejection, rate limiting, eligibility filtering, weekly hour budgets, roadmap revision approval, and multi-stage/non-CS profiles (Class 10, Engineering UG, Healthcare/Commerce/Design).
- `npm run build` (`next build`) succeeds cleanly.
- Live browser verification of full 12-step Demonstration Mode flow.
- Complete project documentation (`README.md`, `AGENTS.md`, `docs/*`) reflecting actual verified status.

## Phase 6: GitHub Publication & Public Deployment
**Acceptance Criteria:**
- Scan repository for secrets and excluded files.
- Push clean commits on `main` to authorised public GitHub repository.
- Deploy to free hosting platform (Vercel Hobby recommended for Next.js API routes) and verify live public URL in a fresh browser session.
