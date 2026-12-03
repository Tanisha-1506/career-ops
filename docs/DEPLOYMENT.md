# Career Ops — Deployment & Environment Guide (`docs/DEPLOYMENT.md`)

## 1. Local Setup & Verification
1. Ensure **Node.js 20+ (LTS)** and **npm 10+** are installed.
2. Clone the repository and install dependencies:
   ```bash
   npm install
   ```
3. Copy `.env.example` to `.env.local` and configure your server-side Google AI Studio key:
   ```env
   GEMINI_API_KEY=your_google_ai_studio_api_key_here
   GEMINI_MODEL=gemini-2.5-flash
   ENABLE_GEMINI_SEARCH_GROUNDING=true
   AI_RATE_LIMIT_RPM=20
   ```
4. Run verification checks:
   ```bash
   npm run typecheck
   npm test
   npm run build
   npm start
   ```
5. Open `http://localhost:3000` and verify `/settings` reports `Verified (gemini-2.5-flash)`.

## 2. Recommended Free Public Hosting (Vercel Hobby Tier)
Vercel's free Hobby tier natively supports Next.js 15 App Router server route handlers (`/api/ai/*`), server-only environment secrets, and zero-cost HTTPS hosting without enabling paid billing:

1. Push the repository to a public GitHub repo (e.g., `https://github.com/Tanisha-1506/career-ops`).
2. Import the GitHub repository on [vercel.com/new](https://vercel.com/new) (Hobby — Free).
3. In **Environment Variables**, add:
   - `GEMINI_API_KEY` = *(your Google AI Studio free-tier API key)*
   - `ENABLE_GEMINI_SEARCH_GROUNDING` = `true`
   - `AI_RATE_LIMIT_RPM` = `20`
4. Click **Deploy** and verify `/api/ai/status` and a full live student journey in an incognito browser session.

## 3. Security Pre-Push Checklist
- `.env` and `.env.*` (except `.env.example`) are excluded via `.gitignore`.
- Secret API keys exist only in server-side environment variables (`process.env.GEMINI_API_KEY`), never in `NEXT_PUBLIC_*` variables or client bundles.
- Digital Twin profile data stays inside each visitor's own browser IndexedDB, ensuring zero cross-user data leakage on a public demo URL.
