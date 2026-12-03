# AGENTS.md — CareerOps 2.0 Agent Architecture & Engineering Guardrails

## 1. Hybrid Intelligence Model
CareerOps combines a **server-side Gemini AI Orchestrator** (`src/lib/ai/orchestrator.ts`) with a **pure Deterministic Career Intelligence & Rule Engine** (`src/lib/domain/*` + `src/lib/knowledge/career-kb.ts`):

1. **Career Analyst (`orchestrateFollowUpQuestions`, `orchestrateCareerDiscovery` / `generateDeterministicRecommendations`)**
   - Generates 1–2 non-repetitive clarification questions when onboarding inputs are ambiguous.
   - Synthesises 3–5 multi-domain pathways with heuristic alignment bands (`strong_alignment`, `promising_fit`, `worth_exploring`), explicit non-aptitude disclaimers, prerequisites, skill gaps, trade-offs, uncertainties, and primary curriculum source links.
2. **Roadmap Architect (`orchestrateRoadmapGeneration` / `generateDeterministicRoadmap`)**
   - Builds phased, prerequisite-linked roadmaps validated as a strict Directed Acyclic Graph (`validateRoadmapGraph`) and sized to `weeklyHoursAvailable` (including `0h/week` exam pauses).
3. **Plan Reviewer (`orchestrateRoadmapRevision` / `generateDeterministicRevisionProposal`)**
   - Creates non-destructive `RoadmapRevisionProposal` diffs when study hours, exam schedules, career goals, or opportunity prep needs change. Never mutates an active roadmap without student approval.
4. **Opportunity Analyst (`orchestrateOpportunityReadiness` + `searchGroundedOpportunities` / `evaluateDeterministicOpportunityReadiness`)**
   - Evaluates stage/location eligibility deterministically (`eligible`, `ineligible`, `unknown`), distinguishes `recurring_opportunity`, `reference_portal`, and `demo_sample` records, and optionally enriches with HTTPS-verified Gemini Google Search grounding.
5. **Career Coach (`orchestrateWeeklyPlan`, `orchestrateMentorChat` / `buildDeterministicWeeklyPlan`, `generateDeterministicMentorReply`)**
   - Packs priority-ranked weekly tasks within `weeklyHoursAvailable` without silent task truncation, exports RFC 5545 `.ics` schedules skipping blocked exam dates, and delivers Digital Twin-grounded coaching.

## 2. Non-Negotiable Engineering Rules
- **Server-Only Credentials:** `GEMINI_API_KEY` is accessed only in `src/lib/ai/gemini-client.ts` on the server.
- **Verified Model Resolution:** `resolveAccessibleGeminiModel()` queries `GET /v1beta/models` and throws `NO_VERIFIED_MODEL` if zero `generateContent`-capable Gemini models are returned—never substituting an unverified hardcoded model name.
- **Deterministic Authority:** DAG cycle checks, milestone lock/unlock state, completion percentages, `0` remaining weeks on completion, weekly hour caps, Scenario Lab counterfactuals, and revision archiving (`roadmapVersions[]`) are enforced deterministically.
- **Honest Provenance:** Every generated artifact records `sourceMode` (`"live_gemini"` | `"deterministic_offline"` | `"offline_demo_fallback"`). Offline outputs are never disguised as live LLM responses.
