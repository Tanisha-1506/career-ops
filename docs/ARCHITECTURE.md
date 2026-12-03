# Career Ops — Technical Architecture (`docs/ARCHITECTURE.md`)

## 1. Architectural Style
Modular monolith built with **Next.js 15 (App Router)** and **TypeScript**, strictly separating presentation, server-side AI orchestration, deterministic domain logic, validation schemas, security guardrails, and persistence.

```
src/
├── app/
│   ├── api/ai/
│   │   ├── status/route.ts         # Live Gemini model verification & diagnostics
│   │   ├── discover/route.ts       # Career Analyst follow-ups & pathway discovery
│   │   ├── roadmap/route.ts        # Roadmap Architect & Plan Reviewer proposals
│   │   ├── opportunities/route.ts  # Grounded search + Opportunity readiness
│   │   └── mentor/route.ts         # Context-aware Mentor & Weekly Planner
│   ├── dashboard/page.tsx          # Career Command Centre (Overview)
│   ├── onboarding/page.tsx         # Stage-adaptive structured + AI assessment
│   ├── discover/page.tsx           # Pathway cards, comparison & selection
│   ├── roadmap/page.tsx            # Phases, prerequisites, tasks, diff approval & history
│   ├── opportunities/page.tsx      # Provenance-labelled Opportunity Radar
│   ├── mentor/page.tsx             # Context-grounded AI Career Mentor
│   ├── profile/page.tsx            # Digital Twin inspector, skill matrix & JSON I/O
│   ├── settings/page.tsx           # Theme, AI status, isolated profiles & data wipe
│   └── page.tsx                    # Landing page & Demo Student loader
├── components/
│   ├── app-shell.tsx               # Responsive desktop sidebar + mobile drawer
│   └── providers/career-ops-provider.tsx
├── lib/
│   ├── ai/
│   │   ├── gemini-client.ts        # Server-only Gemini REST v1beta client + retry
│   │   └── orchestrator.ts         # 5 specialised prompt-driven functions
│   ├── db/
│   │   └── twin-store.ts           # IndexedDB persistence + SSR/Node memory adapter
│   ├── domain/
│   │   ├── career-engine.ts        # Pure deterministic rules (locks, progress, caps)
│   │   ├── opportunities-catalog.ts# Official portals + labelled sample data
│   │   └── demo-profiles.ts        # Labelled 2nd-Yr Eng Demo + synthetic test fixtures
│   ├── security/
│   │   └── guardrails.ts           # Rate limiter, payload caps, prompt-injection filter
│   └── validation/
│       └── schemas.ts              # Strict Zod schemas for inputs, state & AI outputs
└── types/
    └── career-ops.ts               # Shared TypeScript domain interfaces
```

## 2. Data Flow & State Management
1. **Career Digital Twin (`CareerDigitalTwin`):** Stored locally in the browser's IndexedDB (`career-ops-digital-twin-db`) isolated by `profileId`, validated by `CareerDigitalTwinSchema` on load/save/import.
2. **Server AI Boundary:** Client pages send minimal validated context to `/api/ai/*` routes -> `guardrails.ts` checks sliding-window rate limits, payload size, and prompt-injection patterns -> `orchestrator.ts` invokes `gemini-client.ts` -> response JSON is validated against Zod schemas -> deterministic rules (`enforceStageFraming`, `recomputeMilestoneStatuses`, `enforceWeeklyHoursCap`) post-process before returning to the client.
3. **Human-in-the-Loop Revisions:** Roadmap modifications generate `RoadmapRevisionProposal` records (`status: "pending"`). Only explicit student approval calls `applyApprovedProposal()`, which archives the prior roadmap in `roadmapVersions[]` and carries forward completed tasks.
