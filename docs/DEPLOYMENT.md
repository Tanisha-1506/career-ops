# CareerOps 2.0 — Deployment & Environment Guide (`docs/DEPLOYMENT.md`)

## 1. Live Deployment Target
- **Production URL:** https://career-ops-jakx.vercel.app/
- **GitHub Repository:** https://github.com/Tanisha-1506/career-ops.git (single branch: `main`, public, `< 1 MB`)
- **Hosting Platform:** Vercel Hobby (Free Tier)

## 2. Local Build & Verification
```bash
npm install
cp .env.example .env.local   # Optional: set GEMINI_API_KEY for live Gemini calls
npm run typecheck
npm run lint
npm run test:coverage
npm run build
npm start
```

## 3. Enabling Live Gemini AI on Vercel (`career-ops-jakx.vercel.app`)
CareerOps works out of the box using its **Deterministic Offline Intelligence Engine** when no API key is configured. To activate live Google Gemini synthesis on Vercel:
1. Obtain a free API key from [Google AI Studio](https://aistudio.google.com/apikey).
2. Open your Vercel Dashboard → Project **`career-ops`** → **Settings → Environment Variables**.
3. Add (for **Production** and **Preview**):
   - `GEMINI_API_KEY` = `<your_google_ai_studio_key>`
   - `ENABLE_GEMINI_SEARCH_GROUNDING` = `true`
   - `AI_RATE_LIMIT_RPM` = `20`
4. Redeploy the latest `main` deployment and confirm `GET /api/ai/status` (or `/settings`) reports `configured: true, verifiedLive: true`.

## 4. Competition Pre-Push Checklist
- Single branch (`main`) only — zero extra local or remote branches.
- Total repository size `< 8 MB` internal safety target (`< 10 MB` hard competition limit).
- Zero `.env*` secrets, `node_modules`, `.next`, or `.cache` build artifacts tracked in Git.
- Respect the stricter **2-attempt** PromptWars submission limit.
