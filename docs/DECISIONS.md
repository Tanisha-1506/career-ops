# CareerOps 2.0 — Architectural Decision Records (`docs/DECISIONS.md`)

## ADR-001: Modular Monolith with Next.js 15 App Router & Strict TypeScript
- **Decision:** Implement CareerOps as a single Next.js 15 App Router TypeScript repository separating `src/app`, `src/components`, `src/lib/domain`, `src/lib/knowledge`, `src/lib/ai`, `src/lib/db`, `src/lib/security`, and `src/lib/validation`.
- **Rationale:** Isolates `GEMINI_API_KEY` on the server, deploys at ₹0 on Vercel Hobby, keeps repository size `< 1 MB` (well below the `< 10 MB` PromptWars cap), and enables 100% pure unit testing of domain rules.

## ADR-002: IndexedDB v2 Digital Twin with Corruption Quarantine & Salvage
- **Decision:** Store student Digital Twins locally in IndexedDB v2 (`career-ops-digital-twin-db`) with `twins`, `meta`, and `quarantine` stores, `v1 -> v2` competency migration, and partial-field salvage (`migrateAndRecoverTwin`) if a record fails full Zod validation.
- **Rationale:** Protects minor/Class 10 student privacy without external cloud databases and ensures schema evolution or partial storage corruption never silently erases a student's assessment or progress without preserving the raw snapshot in `quarantine`.

## ADR-003: Genuine Deterministic Offline Intelligence Engine + Verified Knowledge Base
- **Decision:** Pair server-side Gemini orchestration with a standalone Deterministic Career Intelligence Engine (`src/lib/domain/intelligence.ts`) backed by 10 primary-source curriculum/career records (`src/lib/knowledge/career-kb.ts`).
- **Rationale:** Ensures every route (`/discover`, `/roadmap`, `/scenarios`, `/dashboard`, `/opportunities`, `/mentor`) delivers real, personalised context-driven computation (`sourceMode: "deterministic_offline"`) even when `GEMINI_API_KEY` is unconfigured or rate-limited, rather than returning static hardcoded demo text.

## ADR-004: Strict DAG Validation & Non-Destructive Revision Proposals
- **Decision:** Enforce 3-color DFS cycle detection, self-loop rejection, phase-order checks, and prerequisite verification (`validateRoadmapGraph`) on both deterministic and AI-generated roadmaps, and require explicit student approval (`RoadmapRevisionProposal`) before promoting `v1.0 -> v2.0`.
- **Rationale:** Prevents deadlocked milestones from malformed LLM outputs and preserves student autonomy and completed task history.

## ADR-005: 60-30-10 Accessible Warm Daylight Palette (WCAG 2.2 AA)
- **Decision:** Default to Warm Off-White `#F8F9FA` (60% background), Calm Slate Blue `#2B4C7E` (primary), Muted Sage `#E6F0F2` / Soft Indigo `#4A6FA5` (30% secondary), and Warm Amber `#E07A5F` paired with dark `#111827` text (`5.9:1` contrast) for CTAs (10%), alongside an accessible Obsidian Dark mode.
- **Rationale:** User-confirmed palette designed to reduce eye strain for Class 10 and college learners while meeting WCAG 2.2 AA contrast ratios (`>= 4.5:1`).
