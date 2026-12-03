# CareerOps 2.0 — AI System Design & Deterministic Controls (`docs/AI_DESIGN.md`)

## 1. Hybrid Deterministic + AI Responsibility Matrix

| Capability | Primary Handler | Deterministic Post-Control |
| :--- | :--- | :--- |
| Career & stream discovery | Gemini `Career Analyst` or `generateDeterministicRecommendations` | `enforceStageFraming` forces `isExploratoryFraming = true` for `class_10` and `intermediate` stages; suitability bands include mandatory heuristic disclaimers. |
| Phased roadmap generation | Gemini `Roadmap Architect` or `generateDeterministicRoadmap` | `DAGValidatedRoadmapAISchema` (`.superRefine(validateRoadmapGraph)`) rejects cycles, self-loops, duplicate IDs, and unknown prerequisites before retry/return; `recomputeMilestoneStatuses` computes lock states. |
| Schedule / goal adaptation | Gemini `Plan Reviewer` or `generateDeterministicRevisionProposal` | Stored strictly as `RoadmapRevisionProposal` (`status: "pending"`); `applyApprovedProposal` archives prior version and carries forward completed task IDs. |
| Weekly sprint scheduling | Gemini `Career Coach` or `buildDeterministicWeeklyPlan` | `enforceWeeklyHoursCap` sorts by `priority` (`high` > `medium` > `low`), splits oversized first tasks explicitly into Sprint Part 1, and handles `0h/week` study pauses. |
| What-if exploration | `simulateCareerScenario` (`scenario-lab.ts`) | 100% deterministic arithmetic and competency-overlap comparison with zero mutation of Digital Twin state. |
| Opportunity eligibility & readiness | `evaluateOpportunityEligibility` + Gemini / `evaluateDeterministicOpportunityReadiness` | Eligibility rules (`eligible`, `ineligible`, `unknown`) are computed deterministically; `/api/ai/opportunities` returns structured deterministic readiness if `GEMINI_API_KEY` is absent. |

## 2. Gemini Client Reliability, Caching & Telemetry (`src/lib/ai/gemini-client.ts`)
- **Verified Model Selection:** Queries `GET /v1beta/models` (cached for 5 minutes) and selects from verified `generateContent` models (`gemini-2.5-flash`, `gemini-2.0-flash`, `gemini-2.5-flash-lite`, `gemini-1.5-flash`). Throws `GeminiClientError("NO_VERIFIED_MODEL", 503)` if none exist.
- **Bounded Validation Retry:** Uses `responseMimeType: "application/json"`, parses via `extractJsonFromText()`, validates with Zod, and retries at most once with exact field/DAG validation feedback.
- **Efficiency & Cost Controls:** Identical `(systemInstruction, userPrompt)` pairs are cached in-memory via SHA-256 for 60 seconds (max 64 entries) and `usageMetadata` token counts are captured on every call.

## 3. Prompt-Injection & External Content Isolation
- Untrusted student text and search snippets pass through `sanitizeUntrustedText()` (NFKC normalization, zero-width & bidi stripping, `</UNTRUSTED_*>` boundary tag removal, role-header neutralization) and are enclosed in `<UNTRUSTED_STUDENT_DATA>` / `<UNTRUSTED_EXTERNAL_CONTENT>` tags with explicit passive-data system rules.
