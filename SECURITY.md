# Security & Privacy Policy (`SECURITY.md`)

## 1. Threat Model & Trust Boundaries

| Boundary | Assets / Data | Implemented Protections |
| :--- | :--- | :--- |
| **Browser ↔ Next.js Server** | Assessment inputs, Digital Twin context, AI requests | Zod schema validation on every endpoint; payload size caps (`48 KB – 128 KB`); sliding-window rate limiting (`AI_RATE_LIMIT_RPM`). |
| **Next.js Server ↔ Gemini API** | `GEMINI_API_KEY`, system instructions | Key read strictly on server (`process.env.GEMINI_API_KEY`), never in `NEXT_PUBLIC_*`; dynamic `/v1beta/models` verification with no silent unverified fallback; strict JSON + Zod output validation. |
| **Prompt Boundary** | Untrusted student text & external web snippets | `sanitizeUntrustedText()` normalizes NFKC, removes zero-width/bidi characters, strips `<UNTRUSTED_*>` / `<system>` delimiter tags, neutralises role prefixes, and wraps data in `<UNTRUSTED_*>` fences inside `orchestrator.ts`. |
| **External Links** | Opportunity & resource URLs | `isSafeExternalUrl()` enforces `https:` only, rejects embedded credentials (`user:pass@`), and blocks loopback/private/cloud-metadata IP ranges (`127.0.0.1`, `169.254.169.254`, `10.*`, `192.168.*`, `.internal`). |
| **Browser Storage (Minors & Privacy)** | Student Digital Twin (IndexedDB) | Data stays in the user's own browser; minimal alias-only profile; explicit user-controlled JSON export, profile deletion, and full data wipe; schema quarantine/recovery prevents silent loss without executing untrusted code. |
| **HTTP Response Headers** | All Next.js routes (`next.config.mjs`) | `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`. |

## 2. Known Security Limitations (Disclosed Honestly)
1. **In-Memory Rate Limiter Scope:** `checkRateLimit()` in `src/lib/security/guardrails.ts` maintains a bounded in-memory sliding window (`MAX_TRACKED_KEYS = 2000`) per Node/serverless instance. In horizontally scaled serverless environments (such as multiple warm Vercel Function containers), limits apply per container rather than globally across instances. Production deployments requiring strict global quotas should pair this guard with an external store (e.g., Upstash Redis) or Vercel WAF rate-limiting rules.
2. **CSP `unsafe-inline` for Next.js Hydration:** `Content-Security-Policy` allows `'unsafe-inline'` on `script-src`/`style-src` for Next.js App Router runtime & pre-paint theme initialization; `frame-ancestors 'none'`, `base-uri 'self'`, and `connect-src 'self'` strictly restrict framing and exfiltration.
3. **Minor-Safe Guidance:** Career Ops collects no full legal names, government IDs, phone numbers, or sensitive financial credentials, and surfaces explicit reminders that Class 10 and younger students should involve parents, teachers, and human mentors in major decisions.
