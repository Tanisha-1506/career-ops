# AGENTS.md — Career Ops Agent Architecture & Engineering Rules

## 1. Central Orchestrator & Specialised Capabilities (`src/lib/ai/orchestrator.ts`)
Career Ops uses a single server-side Gemini orchestrator coordinating five prompt-driven specialist capabilities validated against Zod schemas (`src/lib/validation/schemas.ts`):

1. **Career Analyst (`orchestrateFollowUpQuestions`, `orchestrateCareerDiscovery`)**
   - Generates optional 1–2 non-repetitive clarification questions when assessment inputs are ambiguous.
   - Generates 3–5 multi-domain career recommendations with explicit heuristic suitability bands (`strong_alignment`, `promising_fit`, `worth_exploring`), contributing factors, prerequisites, skill gaps, trade-offs, uncertainties, and low-risk exploration steps.
2. **Roadmap Architect (`orchestrateRoadmapGeneration`)**
   - Constructs a phased, prerequisite-linked roadmap sized to the student's stated weekly hours and learning budget.
3. **Plan Reviewer (`orchestrateRoadmapRevision`)**
   - Generates non-destructive `RoadmapRevisionProposal` objects whenever study time, goals, constraints, or opportunity preparation needs change. Never mutates an active roadmap directly.
4. **Opportunity Analyst (`orchestrateOpportunityReadiness` + `searchGroundedOpportunities`)**
   - Combines optional Gemini Google Search grounding (`tools: [{ google_search: {} }]`) with a curated catalogue of verified official portals and deterministic eligibility filtering.
5. **Career Coach (`orchestrateWeeklyPlan`, `orchestrateMentorChat`)**
   - Produces weekly action plans deterministically capped to `weeklyHoursAvailable` and context-aware coaching grounded in the student's Career Digital Twin.

## 2. Non-Negotiable Engineering Guardrails
- **Server-Only Credentials:** `GEMINI_API_KEY` is read exclusively in `src/lib/ai/gemini-client.ts` on the server and never exposed to client bundles.
- **Dynamic Model Discovery:** Accessible `generateContent` models are verified via `GET /v1beta/models` rather than hardcoded assumptions.
- **Deterministic Authority:** Progress percentages, milestone locking/unlocking, weekly hour caps, eligibility checks, and revision version history are enforced deterministically in `src/lib/domain/career-engine.ts`.
- **Zero-Hallucination Provenance:** Every AI artifact carries an explicit `sourceMode` (`live_gemini` vs `offline_demo_fallback`), and every opportunity carries `verificationStatus` (`verified_official_portal`, `live_search_unverified_details`, or `curated_demo_sample`) with unknown deadlines kept strictly `"unknown"`.
