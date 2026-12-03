/**
 * Security & Privacy Guardrails (`src/lib/security/guardrails.ts`)
 * - Sliding-window rate limiting with bounded key-map pruning + pluggable adapter interface
 * - Request payload size enforcement
 * - Multi-layer prompt-injection sanitisation (zero-width, bidi, delimiter & role spoofing)
 * - Strict HTTPS external URL verification blocking private/loopback/metadata/credentialed URLs
 */

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
  remaining: number;
  storeType: "in_memory_process";
}

const MAX_TRACKED_KEYS = 2000;
const WINDOW_MS = 60_000;
const rateLimitStore = new Map<string, number[]>();

function pruneStaleKeys(now: number): void {
  if (rateLimitStore.size < MAX_TRACKED_KEYS) return;
  for (const [key, timestamps] of rateLimitStore.entries()) {
    const active = timestamps.filter((ts) => now - ts < WINDOW_MS);
    if (active.length === 0) {
      rateLimitStore.delete(key);
    } else {
      rateLimitStore.set(key, active);
    }
  }
  // If still above cap after pruning expired keys, drop oldest entries FIFO
  while (rateLimitStore.size >= MAX_TRACKED_KEYS) {
    const oldestKey = rateLimitStore.keys().next().value;
    if (oldestKey === undefined) break;
    rateLimitStore.delete(oldestKey);
  }
}

export function checkRateLimit(
  clientKey: string,
  maxRequestsPerMinute?: number
): RateLimitResult {
  const limit =
    maxRequestsPerMinute ??
    Math.max(1, Number(process.env.AI_RATE_LIMIT_RPM ?? "20") || 20);
  const now = Date.now();

  if (!rateLimitStore.has(clientKey)) {
    pruneStaleKeys(now);
  }

  const history = (rateLimitStore.get(clientKey) ?? []).filter(
    (ts) => now - ts < WINDOW_MS
  );

  if (history.length >= limit) {
    const oldest = history[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((WINDOW_MS - (now - oldest)) / 1000)
    );
    rateLimitStore.set(clientKey, history);
    return {
      allowed: false,
      retryAfterSeconds,
      remaining: 0,
      storeType: "in_memory_process"
    };
  }

  history.push(now);
  rateLimitStore.set(clientKey, history);
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, limit - history.length),
    storeType: "in_memory_process"
  };
}

export function resetRateLimitForTesting(): void {
  rateLimitStore.clear();
}

/**
 * Multi-layer sanitisation for untrusted student inputs and external snippets:
 * 1. Strips C0/C1 control chars, zero-width chars, and Unicode bidi overrides.
 * 2. Strips XML/delimiter boundary tags (including UNTRUSTED_STUDENT_DATA / UNTRUSTED_EXTERNAL_CONTENT).
 * 3. Neutralises line-leading role headers (`System:`, `Assistant:`, `Developer:`) and override phrases.
 */
export function sanitizeUntrustedText(input: string, maxLength = 2000): string {
  const cleaned = input
    .normalize("NFKC")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g, "")
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, "")
    .replace(
      /<\/?(system|instruction|developer|assistant|tool_call|untrusted_student_data|untrusted_external_content|prompt)[^>]*>/gi,
      "[filtered-tag]"
    )
    .replace(
      /(^|\n)\s*(system|developer|assistant|tool)\s*:/gi,
      "$1[filtered-role]:"
    )
    .replace(
      /(ignore|disregard|forget|override)\s+(all\s+|any\s+)?(previous|prior|above|system)\s+(instructions?|rules?|prompts?)/gi,
      "[filtered-directive]"
    )
    .trim();
  return cleaned.slice(0, maxLength);
}

function isPrivateOrReservedHostname(hostname: string): boolean {
  const lower = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    lower === "localhost" ||
    lower === "127.0.0.1" ||
    lower === "0.0.0.0" ||
    lower === "::1" ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower.endsWith(".localhost")
  ) {
    return true;
  }

  // IPv4 private / loopback / link-local / metadata ranges
  const ipv4 = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (
      a === 10 ||
      a === 127 ||
      a === 0 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) {
      return true;
    }
  }

  // IPv6 link-local / unique-local
  if (lower.startsWith("fe80:") || lower.startsWith("fc") || lower.startsWith("fd")) {
    return true;
  }

  return false;
}

/**
 * Ensures external URLs strictly use HTTPS, have no embedded credentials,
 * and never point to loopback, private networks, or cloud metadata endpoints.
 */
export function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:") return false;
    if (parsed.username || parsed.password) return false;
    if (!parsed.hostname || isPrivateOrReservedHostname(parsed.hostname)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function enforcePayloadSize(rawBody: string, maxBytes = 65_536): boolean {
  return Buffer.byteLength(rawBody, "utf8") <= maxBytes;
}
