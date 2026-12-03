# Career Ops — AI System Design & Validation (`docs/AI_DESIGN.md`)

## 1. Hybrid Deterministic + AI Responsibilities
| Responsibility | Handled By | Rationale |
| :--- | :--- | :--- |
| Pathway synthesis, trade-offs & exploration ideas | Gemini (`Career Analyst`) | Requires open-ended multi-domain reasoning across diverse subject/interest combinations. |
| Exploratory framing for Class 10 / Intermediate | Deterministic (`enforceStageFraming`) + Prompt | Guarantees younger students never receive deterministic life-lock messaging. |
| Phased roadmap & revision drafting | Gemini (`Roadmap Architect` / `Plan Reviewer`) | Tailors tasks and free resources to specific career goals and constraints. |
| Milestone locking, progress %, & task carry-over | Deterministic (`career-engine.ts`) | Mathematical accuracy and state integrity must never depend on LLM arithmetic. |
| Weekly action item generation | Gemini (`Career Coach`) + `enforceWeeklyHoursCap` | AI prioritises tasks; deterministic cap guarantees `allocatedHoursTotal <= weeklyHoursAvailable`. |
| Opportunity eligibility (`eligible` / `ineligible` / `unknown`) | Deterministic (`evaluateOpportunityEligibility`) | Known rules are checked strictly; unknown rules remain `"unknown"`. |

## 2. Structured Validation & Error Recovery
- All Gemini calls request `responseMimeType: "application/json"` and validate parsed payloads against strict Zod schemas (`CareerRecommendationsResponseSchema`, `GeneratedRoadmapAISchema`, `GeneratedRevisionAISchema`, `OpportunityAnalysisAISchema`, `WeeklyPlanAISchema`, `MentorResponseAISchema`).
- If validation fails on attempt 1, `generateValidatedStructuredOutput` performs 1 bounded retry appending exact Zod issue feedback before raising `GeminiClientError("MALFORMED_OUTPUT")`.
- Every generated artifact stores `sourceMode: "live_gemini"` or `"offline_demo_fallback"` so simulated demonstration data is never disguised as live AI output.

## 3. Prompt-Injection & Untrusted Data Defences
- Student free-text fields and retrieved web snippets are sanitised via `sanitizeUntrustedText()` (stripping control characters, role-spoofing XML tags, and override directives) and wrapped inside `<UNTRUSTED_STUDENT_DATA>` and `<UNTRUSTED_EXTERNAL_CONTENT>` delimiters with explicit system instructions to treat enclosed text strictly as passive data.
