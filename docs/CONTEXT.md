# CareerOps 2.0 — Project Context & Handoff (`docs/CONTEXT.md`)

**Last Updated:** 2026-12-04 01:56 IST  
**Product:** CareerOps 2.0 — *Your future. One step ahead.*  
**Competition:** PromptWars × Referral Community (Hack2skill) — **Vertical: AI-Powered Career OS**  
**Public Repository:** https://github.com/Tanisha-1506/career-ops.git (`main` branch only)  
**Live Vercel URL:** https://career-ops-jakx.vercel.app/

---

## 1. Verified Status Summary

| Area | Status | Details |
| :--- | :--- | :--- |
| **Primary Persona** | **USER CONFIRMED & VERIFIED** | **Ananya (Class 10 Explorer)** prioritized as default demo persona alongside 2nd-Year Engineering & Commerce presets. |
| **60-30-10 Accessible Palette** | **USER CONFIRMED & VERIFIED** | Warm Off-White `#F8F9FA` (60%), Primary Slate Blue `#2B4C7E`, Muted Sage `#E6F0F2` / Soft Indigo `#4A6FA5` (30%), Warm Amber `#E07A5F` + `#111827` dark ink (`5.9:1` AA contrast) (10%). |
| **TypeScript & ESLint** | **VERIFIED** | `npm run typecheck` (`0` errors) and `npm run lint` (`0` warnings/errors). |
| **Test Suite & Coverage** | **VERIFIED** | `15/15` tests passing (`93.11%` line coverage, `93.81%` function coverage) via `npm run test:coverage`. |
| **Production Build & Headers** | **VERIFIED** | `18/18` Next.js 15.5.29 routes built (`103 kB` shared First Load JS); all `10` UI pages return `HTTP 200`; CSP & security headers verified. |
| **Repo Size & Branch Policy** | **VERIFIED** | Single branch `main`, total repository size `< 1 MB` (strictly below `< 8 MB` internal safety target and `< 10 MB` competition limit). |
| **Live Gemini Cloud Key** | **BLOCKED (Optional User Action)** | Add `GEMINI_API_KEY` in `.env.local` locally or in Vercel **Settings → Environment Variables** to enable live Gemini synthesis alongside the built-in Deterministic Offline Engine. |

---

## 2. Competition Submission Safeguards
- **Attempt Limit Discrepancy:** Event-specific PromptWars instructions specify **maximum 2 attempts**, whereas the general Google Doc guide mentions 3. Always treat **2 attempts** as the binding limit.
- **Single-Branch Rule:** Never push or create additional branches on `origin`; keep all commits on `main`.
- **Size Rule:** `.gitignore` excludes `node_modules`, `.next`, `.cache`, and `.env*`, keeping total repo size `< 1 MB`.

---

## 3. Local Development Quick Reference (Windows PowerShell)
```powershell
$env:PATH = "C:\Users\gundu\.gemini\antigravity\brain\8780cdee-09f6-40ec-9ee0-9b5983d85f31\scratch\node-v22.14.0-win-x64;" + $env:PATH
Set-Location "c:\Users\gundu\OneDrive\Desktop\prompt wars\career ops"
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run test:coverage
npm.cmd run build
npm.cmd run dev
```
