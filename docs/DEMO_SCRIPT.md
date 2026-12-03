# Career Ops — Live Demonstration Script (`docs/DEMO_SCRIPT.md`)

**Target Duration:** 4–5 minutes  
**Persona:** Aarav — 2nd-Year B.Tech Engineering Student (Basic Python, enjoys Mathematics & Technology, undecided career direction, 10 hours/week, ₹0 free-only budget, no portfolio yet).

## 12-Step Live Demonstration Walkthrough

1. **Load Assessment (`/` → `/onboarding` or `Load Labelled Demo Student`):**
   - Open Career Ops landing page. Click **"Load Labelled Demo Student (2nd-Yr Eng)"** (or inspect all 12 fields on `/onboarding` showing basic Python, Engineering Mathematics, 10h/week, free budget, no portfolio).
2. **Generate Personalised Career Recommendations (`/discover`):**
   - Click **"Generate Live Gemini Pathways"** (when `GEMINI_API_KEY` is configured) or inspect the clearly badged fallback if offline.
   - Highlight the heuristic alignment indicator, explicit non-aptitude disclaimer, prerequisites, skill gaps, trade-offs, and side-by-side **Compare** table.
3. **Select One Suitable Career (`/discover`):**
   - Choose **Applied AI & Data Systems Engineer** (or top live Gemini match) and click **"Select Career & Build Roadmap"**.
4. **Inspect Generated Roadmap (`/roadmap`):**
   - Show `v1.0`, `10h/week target`, non-guaranteed pace note, unlocked Phase 1 Milestone 1, and locked dependent Milestone 2 (`Requires: ms-1...`).
5. **Review Next Best Action (`/dashboard`):**
   - Navigate to **Overview** (`/dashboard`). Show the **Next Best Action** card and the **Weekly Action Plan** capped deterministically to `<= 10h`.
6. **Inspect Relevant Opportunities (`/opportunities`):**
   - Open **Opportunity Radar**. Show provenance badges (`Verified Official Portal` for Smart India Hackathon, GSoC, Kaggle vs `Curated Demonstration Sample`), deterministic eligibility (`eligible` vs `unknown`), and `unknown` rolling deadlines preserved honestly.
7. **Complete a Milestone (`/roadmap`):**
   - Return to **Roadmap** and check off the tasks in Phase 1, Milestone 1.
   - Point out three real-time effects: Milestone 1 turns **Completed**, dependent Milestone 2 automatically unlocks from **Locked** to **Available**, and Milestone-Verified skills + XP update in the Digital Twin!
8. **Change Available Study Time (`/roadmap`):**
   - Click **"Update Hours / Propose Revision"**, slide weekly hours from **10h/week down to 6h/week**, and enter reason: *"Upcoming 2nd-year semester exams reduced weekly availability."*
9. **Generate Intelligent Roadmap Revision (`/roadmap`):**
   - Click **"Generate Proposed Revision"**. Show that `v1.0` is NOT overwritten silently.
10. **Inspect Proposed Changes (`/roadmap`):**
    - Walk through the **Pending Roadmap Revision Proposal** card: What Will Change, Why It Should Change, Workload Impact (`10h -> 6h/wk`), Retained Milestones, and Trade-Offs.
11. **Approve the Revision (`/roadmap`):**
    - Click **"Approve & Apply Revision"**. Verify active roadmap promotes to **`v2.0` (6h/wk)**, completed tasks remain checked, and **`v1.0` is preserved in History (`History (1)`)**.
12. **Demonstrate Updated Persistent Student Context (`/mentor` & `/profile`):**
    - Reload the browser page (`F5`) to prove IndexedDB persistence.
    - Open **AI Mentor** (`/mentor`) to show the updated `6h/wk` and `v2.0` progress in the grounded context bar, and open **My Profile** (`/profile`) to show upgraded skills and the full chronological decision audit log.
