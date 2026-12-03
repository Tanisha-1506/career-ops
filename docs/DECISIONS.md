# Career Ops — Architectural & Product Decisions Log

## ADR-001: Modular Monolith with Next.js 15 App Router & TypeScript
- **Decision:** Build Career Ops as a single Next.js 15 (App Router) TypeScript repository separating `src/app` (routes, UI pages & API endpoints), `src/components` (shared shell & provider), `src/lib/domain` (pure deterministic business logic), `src/lib/ai` (server-only Gemini orchestrator), `src/lib/db` (persistence adapter), `src/lib/security` (guardrails), and `src/lib/validation` (Zod schemas).
- **Rationale:** Satisfies server-side secret isolation for `GEMINI_API_KEY`, deploys seamlessly to free Next.js platforms (Vercel), avoids microservice/queue overhead, and keeps deterministic rules 100% unit-testable.

## ADR-002: IndexedDB Digital Twin Persistence with Explicit Disclosure & Session Isolation
- **Decision:** Use IndexedDB (`idb`) as the client-side Career Digital Twin repository with isolated `profileId` namespaces (`default-student`, `demo-second-year-eng`, and user-created `guest-*` profiles), JSON export/import, and one-click deletion, accompanied by a clear UI disclosure that data is stored locally in the current browser.
- **Rationale:** Host environment has no pre-configured Firebase credentials; Firebase setup would introduce external console blockers under a <2-hour deadline. IndexedDB persists reliably across reloads/navigation without paid cloud dependencies while keeping user data private.

## ADR-003: Direct Typed Gemini REST v1beta Adapter + Runtime Model Verification
- **Decision:** Implement `src/lib/ai/gemini-client.ts` over the official Google Generative Language `v1beta` HTTPS API using native Node 22 `fetch`, `AbortSignal.timeout`, structured JSON generation (`responseMimeType: "application/json"`), Zod post-validation with bounded retry, and `/v1beta/models` capability discovery.
- **Rationale:** Zero opaque SDK version mismatches, exact visibility into accessible Gemini models (`gemini-2.5-flash`, `gemini-2.0-flash`, etc.) for any Google AI Studio key, native support for optional `google_search` grounding metadata inspection, and strict Zod validation before any output enters application state.

## ADR-004: Human-in-the-Loop Proposal Workflow for Roadmap Changes
- **Decision:** AI never mutates an active roadmap directly. Revisions (from constraint changes, mentor suggestions, or opportunity prep tasks) create a `RoadmapRevisionProposal` containing explicit diffs, retained milestones, added/removed tasks, workload delta, and trade-offs. Applying a proposal snapshots the current roadmap into `roadmapVersions[]` before promoting the new version.
- **Rationale:** Enforces approved product autonomy boundaries and prevents silent loss of student progress.

## ADR-005: Strict Provenance Labelling in Opportunity Radar
- **Decision:** Every opportunity carries an explicit `provenance` enum (`live_grounded` | `curated_verified_link` | `demo_sample`) and `verificationStatus`. Curated reference programs (e.g., Smart India Hackathon, Google Summer of Code, INSPIRE Scholarship, KVPY/IISER internships, Kaggle, Design/Law fellowships) link to official portals with unknown rolling deadlines explicitly marked `unknown` rather than invented dates.
- **Rationale:** Complies strictly with the Zero-Hallucination Engineering Policy.
