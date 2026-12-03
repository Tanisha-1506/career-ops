# CareerOps 2.0 — Technical Architecture (`docs/ARCHITECTURE.md`)

## 1. Architectural Overview
CareerOps is a **modular Next.js 15 (App Router) TypeScript monolith** designed for zero-cost public deployment, strict deterministic correctness, server-side AI credential isolation, and privacy-preserving client persistence.

```mermaid
flowchart TD
    UI["Next.js 15 Accessible UI (10 Routes)\n60-30-10 Warm Daylight & Obsidian Dark"]
    Twin["IndexedDB Digital Twin v2 (twin-store.ts)\nMigration v1->v2 + Corruption Quarantine"]
    Det["Deterministic Domain Layer (src/lib/domain/*)\nDAG Validator · Weekly Scheduler · Scenario Lab · Offline Engine"]
    KB["Verified Career Knowledge Base (career-kb.ts)\n10 Primary-Source Pathways + Opportunity Catalogue"]
    API["Next.js Server API Routes (/api/ai/*)\nRate Limit + Payload Cap + Sanitizer (guardrails.ts)"]
    Orch["Gemini Orchestrator (orchestrator.ts)\nZod + DAG superRefine + 60s SHA-256 Cache"]
    Gem["Google Gemini REST v1beta\n/v1beta/models Verification + JSON Mode"]

    UI <--> Twin
    UI --> Det
    Det --> KB
    UI --> API
    API --> Orch
    Orch --> KB
    Orch --> Det
    Orch --> Gem
```

## 2. Module Boundaries

| Layer | Path | Responsibility |
| :--- | :--- | :--- |
| **Presentation & A11y** | `src/app/*`, `src/components/*` | 10 responsive WCAG 2.2 AA pages, Skip link, ARIA mobile drawer, zero-FOUC theme script, Interactive + Accessible List roadmap views. |
| **Deterministic Rules** | `src/lib/domain/career-engine.ts`, `roadmap-validator.ts`, `weekly-scheduler.ts`, `scenario-lab.ts`, `intelligence.ts` | Pure, side-effect-free TypeScript functions enforcing DAG validity, prerequisite locks, `0h/week` pauses, Sprint Part 1 task packing, `.ics` export, counterfactual simulation, and offline intelligence. |
| **Knowledge & Provenance** | `src/lib/knowledge/career-kb.ts`, `src/lib/domain/opportunities-catalog.ts` | Curated Indian & global stream/career pathways and opportunities with `verifiedAt`, `recordKind`, `expiresAt`, and HTTPS primary URLs. |
| **Validation Contracts** | `src/lib/validation/schemas.ts`, `src/types/career-ops.ts` | Single source of truth Zod schemas for API payloads, Digital Twin v2 state, and structured AI responses. |
| **Security Guardrails** | `src/lib/security/guardrails.ts`, `next.config.mjs` | Response security headers (`CSP`, `X-Frame-Options`, `nosniff`), bounded 2,000-key sliding-window rate limiter, NFKC/bidi/delimiter prompt-injection filter, and SSRF-safe HTTPS URL validator. |
| **AI Adapter & Orchestrator** | `src/lib/ai/gemini-client.ts`, `src/lib/ai/orchestrator.ts` | Server-only Gemini REST `v1beta` client with dynamic model discovery, 60s SHA-256 response cache, token telemetry, and bounded validation retry. |
| **Persistence** | `src/lib/db/twin-store.ts` | Browser IndexedDB v2 store (`twins`, `meta`, `quarantine`) with automatic Node/SSR in-memory fallback for unit testing. |

## 3. Human-in-the-Loop Revision Lifecycle

```mermaid
sequenceDiagram
    participant S as Student
    participant SLab as Scenario Lab / Roadmap UI
    participant Engine as Plan Reviewer (AI or Deterministic)
    participant Twin as Career Digital Twin v2

    S->>SLab: Adjusts weekly hours (e.g. 6h -> 0h exam pause) or goal
    SLab->>Engine: Request non-destructive revision
    Engine-->>Twin: Save RoadmapRevisionProposal (status: "pending")
    Note over S,Twin: Active roadmap v1.0 remains untouched
    S->>Twin: Inspects diff & clicks "Approve & Apply"
    Twin->>Twin: Archives v1.0 in roadmapVersions[], promotes v2.0, preserves completed tasks
```
