# CareerOps 2.0 — Product Specification (`docs/PRODUCT_SPEC.md`)

**Product Name:** CareerOps 2.0  
**Tagline:** Your future. One step ahead.  
**Category:** Personal AI Career Operating System  
**Competition:** PromptWars × Referral Community (Hack2skill) — Vertical: AI-Powered Career OS

## 1. Core Problem Addressed
Students—especially **Class 10 students** choosing between MPC, BiPC, Commerce, Humanities/Design, and Vocational streams—face fragmented advice, pseudo-scientific aptitude tests that claim deterministic percentages, generic chatbots that lose context across sessions, and rigid study schedules that collapse during board or semester exams.

## 2. Persona Priority & Lifecycle Coverage
- **Primary Showcase Persona (User Confirmed):** **Ananya — Class 10 Explorer** (`6h/week`, `₹0` free-only budget, Hyderabad, balancing Class 10 board exams while comparing MPC, BiPC, Commerce, Design/Humanities, and Vocational tracks without premature career lock-in).
- **Supported Educational Lifecycle:** Class 10, Intermediate/Diploma, Undergraduate (Years 1–3), Final-Year Students, and Graduates/Early-Career Professionals.
- **Supported Career Domains (10):** Technology, Engineering, Healthcare/Medicine, Business/Management, Commerce/Finance, Law/Policy, Science/Research, Design/Creative, Arts/Humanities, and Vocational/Skilled Careers.

## 3. Functional Modules Implemented
1. **Progressive Assessment (`/onboarding`):** 4-step wizard (`Stage & Academics`, `Interests & Strengths`, `Goals & Pace`, `Review & Clarify`) supporting `undecided` answers, `0`–`45h/week` study pace, blocked exam dates, incremental **Save Progress**, and optional AI clarification questions.
2. **Career Discovery (`/discover`):** 3–5 pathways grounded in `src/lib/knowledge/career-kb.ts` (`10` primary-source pathways) or live Gemini synthesis, heuristic suitability indicators with mandatory non-aptitude disclaimers, side-by-side comparison, and automatic exploratory framing for Class 10/Intermediate learners.
3. **Adaptive DAG Roadmap (`/roadmap`):** Strict Directed Acyclic Graph validation (`validateRoadmapGraph`), Interactive + Accessible List views, *"Why is this locked?"* banners, milestone-demonstrated competency recording, `0h/week` exam pauses, inspectable `RoadmapRevisionProposal` diffs, and archived version history.
4. **What-If Scenario Lab (`/scenarios`):** Isolated counterfactual simulator comparing weekly hour shifts, multi-week exam pauses, budget changes, opportunity prep overhead, and alternative career switches (with reusable skill overlap) without mutating the active twin.
5. **Command Centre & Weekly Planner (`/dashboard`):** Student-question summary cards (*Current Focus, Next Single Action, Why It Matters, Progress & Pace*), priority-packed weekly sprint items without silent task truncation, context-mismatch alerts, and RFC 5545 `.ics` calendar export.
6. **Opportunity Radar (`/opportunities`):** Distinguishes `Recurring Program`, `Official Directory`, and `Demo Sample` entries across Class 10 & college programs (DST INSPIRE, NCERT Science Exhibition, NSP, SIH, GSoC, Kaggle, Design, Law, Skill India) with deterministic eligibility and live/offline readiness evaluation.
7. **Context-Grounded Mentor (`/mentor`):** 5-role specialist routing grounded in the student's live Digital Twin with honest offline deterministic fallback.
8. **Career Digital Twin v2 (`/profile`, `/settings`):** IndexedDB v2 store separating Milestone-Demonstrated Competencies from Self-Reported Skills, multi-profile isolation, quarantine salvage of corrupted data, JSON export/import, and one-click wipe.
