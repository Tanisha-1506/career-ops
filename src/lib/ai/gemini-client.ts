import { z } from "zod";
import crypto from "node:crypto";

/**
 * Server-Only Gemini API Client (`src/lib/ai/gemini-client.ts`)
 * - Never imported in client components.
 * - Dynamically verifies accessible Gemini models via `/v1beta/models` — NEVER substitutes
 *   an unverified hardcoded model if model discovery returns zero generateContent models.
 * - Captures token telemetry, deduplicates identical in-window requests, and enforces
 *   strict Zod + semantic validation with bounded retry.
 */

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

const PREFERRED_MODELS = [
  "gemini-2.5-flash",
  "gemini-2.0-flash",
  "gemini-2.5-flash-lite",
  "gemini-1.5-flash"
];

let cachedVerifiedModel: {
  model: string;
  checkedAt: number;
  availableModels: string[];
} | null = null;

// Short-lived response cache (60s TTL, max 64 entries) to avoid duplicate token burn
const responseCache = new Map<
  string,
  { expiresAt: number; data: unknown; modelUsed: string }
>();

export type GeminiErrorCode =
  | "MISSING_API_KEY"
  | "INVALID_API_KEY"
  | "NO_VERIFIED_MODEL"
  | "RATE_LIMITED"
  | "UPSTREAM_ERROR"
  | "TIMEOUT"
  | "MALFORMED_OUTPUT";

export class GeminiClientError extends Error {
  public readonly code: GeminiErrorCode;
  public readonly statusCode: number;

  constructor(message: string, code: GeminiErrorCode, statusCode = 500) {
    super(message);
    this.name = "GeminiClientError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export function clearGeminiCachesForTesting(): void {
  cachedVerifiedModel = null;
  responseCache.clear();
}

export function getServerGeminiApiKey(): string | null {
  const key =
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    "";
  return key.length > 10 ? key : null;
}

/**
 * Queries Google Generative Language API `/v1beta/models` to verify actual accessible
 * `generateContent`-capable models for the configured API key.
 * Throws `NO_VERIFIED_MODEL` if zero verified models are returned.
 */
export async function resolveAccessibleGeminiModel(
  apiKey?: string,
  fetchImpl: typeof fetch = fetch
): Promise<{
  selectedModel: string;
  availableModels: string[];
}> {
  const key = apiKey ?? getServerGeminiApiKey();
  if (!key) {
    throw new GeminiClientError(
      "Server GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to .env.local or use the Deterministic Offline Engine.",
      "MISSING_API_KEY",
      503
    );
  }

  const now = Date.now();
  if (
    fetchImpl === fetch &&
    cachedVerifiedModel &&
    now - cachedVerifiedModel.checkedAt < 5 * 60_000
  ) {
    return {
      selectedModel: cachedVerifiedModel.model,
      availableModels: cachedVerifiedModel.availableModels
    };
  }

  const envOverride = process.env.GEMINI_MODEL?.trim();

  try {
    const res = await fetchImpl(
      `${GEMINI_API_BASE}/models?key=${encodeURIComponent(key)}`,
      {
        method: "GET",
        signal: AbortSignal.timeout(10_000)
      }
    );

    if (res.status === 429) {
      throw new GeminiClientError(
        "Gemini API quota/rate limit reached while checking accessible models.",
        "RATE_LIMITED",
        429
      );
    }

    if (res.status === 400 || res.status === 401 || res.status === 403) {
      throw new GeminiClientError(
        `Gemini API key rejected (HTTP ${res.status}). Verify GEMINI_API_KEY.`,
        "INVALID_API_KEY",
        401
      );
    }

    if (!res.ok) {
      throw new GeminiClientError(
        `Gemini model discovery failed (HTTP ${res.status}).`,
        "UPSTREAM_ERROR",
        502
      );
    }

    const json = (await res.json()) as {
      models?: Array<{
        name?: string;
        supportedGenerationMethods?: string[];
      }>;
    };

    const generateCapable = (json.models ?? [])
      .filter((m) =>
        (m.supportedGenerationMethods ?? []).includes("generateContent")
      )
      .map((m) => (m.name ?? "").replace(/^models\//, ""))
      .filter((name) => name.startsWith("gemini-"));

    if (generateCapable.length === 0) {
      throw new GeminiClientError(
        "No generateContent-capable Gemini models are accessible for this API key.",
        "NO_VERIFIED_MODEL",
        503
      );
    }

    let chosen = "";
    if (envOverride && generateCapable.includes(envOverride)) {
      chosen = envOverride;
    } else {
      for (const candidate of PREFERRED_MODELS) {
        if (generateCapable.includes(candidate)) {
          chosen = candidate;
          break;
        }
      }
    }

    if (!chosen) {
      chosen =
        generateCapable.find((m) => m.includes("flash")) ?? generateCapable[0];
    }

    if (fetchImpl === fetch) {
      cachedVerifiedModel = {
        model: chosen,
        checkedAt: now,
        availableModels: generateCapable
      };
    }

    return { selectedModel: chosen, availableModels: generateCapable };
  } catch (err) {
    if (err instanceof GeminiClientError) throw err;
    throw new GeminiClientError(
      `Unable to reach Gemini API endpoint: ${err instanceof Error ? err.message : "Network error"}`,
      "TIMEOUT",
      504
    );
  }
}

export function extractJsonFromText(rawText: string): unknown {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch?.[1]) {
      return JSON.parse(fenceMatch[1].trim());
    }
    const firstBrace = trimmed.indexOf("{");
    const lastBrace = trimmed.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Response did not contain valid JSON object.");
  }
}

export type TokenUsageMetadata = {
  promptTokens: number;
  candidateTokens: number;
  totalTokens: number;
};

/**
 * Generates structured JSON validated against a strict Zod schema with bounded retry (max 2 attempts).
 */
export async function generateValidatedStructuredOutput<T>(options: {
  systemInstruction: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  temperature?: number;
  timeoutMs?: number;
  maxRetries?: number;
  enableCache?: boolean;
  fetchImpl?: typeof fetch;
}): Promise<{
  data: T;
  modelUsed: string;
  latencyMs: number;
  tokenUsage?: TokenUsageMetadata;
}> {
  const fetchFn = options.fetchImpl ?? fetch;
  const apiKey = getServerGeminiApiKey();
  if (!apiKey) {
    throw new GeminiClientError(
      "GEMINI_API_KEY is not configured on the server.",
      "MISSING_API_KEY",
      503
    );
  }

  const cacheKey =
    options.enableCache !== false
      ? crypto
          .createHash("sha256")
          .update(`${options.systemInstruction}::${options.userPrompt}`)
          .digest("hex")
      : null;

  if (cacheKey) {
    const hit = responseCache.get(cacheKey);
    if (hit && hit.expiresAt > Date.now()) {
      return {
        data: hit.data as T,
        modelUsed: hit.modelUsed,
        latencyMs: 0
      };
    }
  }

  const { selectedModel } = await resolveAccessibleGeminiModel(apiKey, fetchFn);
  const attempts = Math.min(2, Math.max(1, (options.maxRetries ?? 1) + 1));
  const timeoutMs = options.timeoutMs ?? 28_000;
  const startedAt = Date.now();
  let lastValidationError = "";

  for (let attempt = 1; attempt <= attempts; attempt++) {
    const promptWithFeedback =
      attempt === 1
        ? options.userPrompt
        : `${options.userPrompt}\n\nIMPORTANT VALIDATION FIX REQUIRED: Your previous JSON failed validation (${lastValidationError}). Return ONLY a valid JSON object satisfying every required field and DAG constraint.`;

    let res: Response;
    try {
      res = await fetchFn(
        `${GEMINI_API_BASE}/models/${encodeURIComponent(selectedModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(timeoutMs),
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: options.systemInstruction }]
            },
            contents: [
              {
                role: "user",
                parts: [{ text: promptWithFeedback }]
              }
            ],
            generationConfig: {
              temperature: options.temperature ?? 0.35,
              responseMimeType: "application/json"
            }
          })
        }
      );
    } catch (err) {
      throw new GeminiClientError(
        `Gemini request timed out or failed: ${err instanceof Error ? err.message : "Network error"}`,
        "TIMEOUT",
        504
      );
    }

    if (res.status === 429) {
      throw new GeminiClientError(
        "Gemini API rate limit reached (HTTP 429). Wait briefly or use the Deterministic Offline Engine.",
        "RATE_LIMITED",
        429
      );
    }

    if (res.status === 400 || res.status === 401 || res.status === 403) {
      throw new GeminiClientError(
        `Gemini API rejected credentials or request (HTTP ${res.status}).`,
        "INVALID_API_KEY",
        401
      );
    }

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new GeminiClientError(
        `Gemini API returned HTTP ${res.status}${errBody ? `: ${errBody.slice(0, 180)}` : ""}`,
        "UPSTREAM_ERROR",
        502
      );
    }

    const payload = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
      usageMetadata?: {
        promptTokenCount?: number;
        candidatesTokenCount?: number;
        totalTokenCount?: number;
      };
    };

    const rawText =
      payload.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("") ?? "";

    if (!rawText) {
      lastValidationError = "Empty candidate output from Gemini.";
      continue;
    }

    try {
      const parsedJson = extractJsonFromText(rawText);
      const validated = options.schema.safeParse(parsedJson);
      if (validated.success) {
        if (cacheKey) {
          if (responseCache.size >= 64) {
            const first = responseCache.keys().next().value;
            if (first !== undefined) responseCache.delete(first);
          }
          responseCache.set(cacheKey, {
            expiresAt: Date.now() + 60_000,
            data: validated.data,
            modelUsed: selectedModel
          });
        }
        return {
          data: validated.data,
          modelUsed: selectedModel,
          latencyMs: Date.now() - startedAt,
          tokenUsage: payload.usageMetadata
            ? {
                promptTokens: payload.usageMetadata.promptTokenCount ?? 0,
                candidateTokens: payload.usageMetadata.candidatesTokenCount ?? 0,
                totalTokens: payload.usageMetadata.totalTokenCount ?? 0
              }
            : undefined
        };
      }
      lastValidationError = validated.error.issues
        .slice(0, 4)
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
    } catch (parseErr) {
      lastValidationError =
        parseErr instanceof Error ? parseErr.message : "Invalid JSON syntax";
    }
  }

  throw new GeminiClientError(
    `Gemini output failed strict schema validation after ${attempts} attempt(s): ${lastValidationError}`,
    "MALFORMED_OUTPUT",
    502
  );
}

export type GroundedOpportunityCandidate = {
  title: string;
  url: string;
  snippet: string;
};

export async function searchGroundedOpportunities(query: string): Promise<{
  supported: boolean;
  items: GroundedOpportunityCandidate[];
  modelUsed?: string;
  note: string;
}> {
  if (process.env.ENABLE_GEMINI_SEARCH_GROUNDING === "false") {
    return {
      supported: false,
      items: [],
      note: "Live Gemini Search grounding disabled via configuration."
    };
  }

  const apiKey = getServerGeminiApiKey();
  if (!apiKey) {
    return {
      supported: false,
      items: [],
      note: "GEMINI_API_KEY not set — showing verified official portals and labelled curated opportunities."
    };
  }

  try {
    const { selectedModel } = await resolveAccessibleGeminiModel(apiKey);
    const res = await fetch(
      `${GEMINI_API_BASE}/models/${encodeURIComponent(selectedModel)}:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(18_000),
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `Find official student hackathons, scholarships, internships, or research opportunities relevant to: ${query}. Provide concise factual descriptions only.`
                }
              ]
            }
          ],
          tools: [{ google_search: {} }],
          generationConfig: {
            temperature: 0.2
          }
        })
      }
    );

    if (!res.ok) {
      return {
        supported: false,
        items: [],
        modelUsed: selectedModel,
        note: `Google Search grounding not available on current API tier/model (HTTP ${res.status}); falling back cleanly to curated official portals.`
      };
    }

    const payload = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
        groundingMetadata?: {
          groundingChunks?: Array<{
            web?: { uri?: string; title?: string };
          }>;
        };
      }>;
    };

    const chunks = payload.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    const summaryText =
      payload.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join(" ") ??
      "";

    const items: GroundedOpportunityCandidate[] = [];
    const seen = new Set<string>();
    for (const chunk of chunks) {
      const uri = chunk.web?.uri?.trim();
      const title = chunk.web?.title?.trim();
      if (uri && title && uri.startsWith("https://") && !seen.has(uri)) {
        seen.add(uri);
        items.push({
          title: title.slice(0, 140),
          url: uri,
          snippet: summaryText.slice(0, 240)
        });
      }
    }

    return {
      supported: items.length > 0,
      items: items.slice(0, 5),
      modelUsed: selectedModel,
      note:
        items.length > 0
          ? `Retrieved ${items.length} live grounded web source(s) via Gemini Google Search.`
          : "Search completed with no grounded web chunks returned; displaying curated official portals."
    };
  } catch {
    return {
      supported: false,
      items: [],
      note: "Live search timed out or unavailable; displaying curated official portals."
    };
  }
}
