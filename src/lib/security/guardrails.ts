/**
 * Security & Privacy Guardrails (Section 16):
 * - Sliding-window rate limiting per IP/session identifier
 * - Request payload size enforcement
 * - Prompt-injection sanitisation & untrusted data fencing
 * - Safe external URL verification
 */

const rateLimitStore = new Map<string, number[]>();

export function checkRateLimit(
  clientKey: string,
  maxRequestsPerMinute?: number
): { allowed: boolean; retryAfterSeconds: number; remaining: number } {
  const limit =
    maxRequestsPerMinute ??
    Math.max(1, Number(process.env.AI_RATE_LIMIT_RPM ?? "20") || 20);
  const now = Date.now();
  const windowMs = 60_000;

  const history = (rateLimitStore.get(clientKey) ?? []).filter(
    (ts) => now - ts < windowMs
  );

  if (history.length >= limit) {
    const oldest = history[0] ?? now;
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((windowMs - (now - oldest)) / 1000)
    );
    rateLimitStore.set(clientKey, history);
    return { allowed: false, retryAfterSeconds, remaining: 0 };
  }

  history.push(now);
  rateLimitStore.set(clientKey, history);
  return {
    allowed: true,
    retryAfterSeconds: 0,
    remaining: Math.max(0, limit - history.length)
  };
}

export function resetRateLimitForTesting(): void {
  rateLimitStore.clear();
}

/**
 * Neutralises common prompt-injection boundary breaks and control characters
 * before embedding user or retrieved external text inside structured prompts.
 */
export function sanitizeUntrustedText(input: string, maxLength = 2000): string {
  const cleaned = input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/<\/?(system|instruction|developer|assistant|tool_call)[^>]*>/gi, "[filtered-tag]")
    .replace(/ignore\s+(all\s+)?(previous|prior|above)\s+instructions/gi, "[filtered-directive]")
    .trim();
  return cleaned.slice(0, maxLength);
}

/**
 * Ensures external URLs only use safe http/https schemes.
 */
export function isSafeExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function enforcePayloadSize(rawBody: string, maxBytes = 65_536): boolean {
  return Buffer.byteLength(rawBody, "utf8") <= maxBytes;
}
