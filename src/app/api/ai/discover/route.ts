import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AssessmentDataSchema } from "@/lib/validation/schemas";
import {
  orchestrateCareerDiscovery,
  orchestrateFollowUpQuestions
} from "@/lib/ai/orchestrator";
import { GeminiClientError } from "@/lib/ai/gemini-client";
import { checkRateLimit, enforcePayloadSize } from "@/lib/security/guardrails";

const DiscoverRequestSchema = z.object({
  action: z.enum(["followup", "recommendations"]),
  assessment: AssessmentDataSchema
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local-client";
  const rl = checkRateLimit(`discover:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait briefly before retrying.", code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const rawBody = await req.text();
  if (!enforcePayloadSize(rawBody, 48_000)) {
    return NextResponse.json(
      { error: "Request payload exceeds maximum allowed size.", code: "PAYLOAD_TOO_LARGE" },
      { status: 413 }
    );
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { error: "Malformed JSON request body.", code: "INVALID_INPUT" },
      { status: 400 }
    );
  }

  const validated = DiscoverRequestSchema.safeParse(parsedBody);
  if (!validated.success) {
    return NextResponse.json(
      {
        error: "Invalid assessment input.",
        code: "INVALID_INPUT",
        details: validated.error.issues.slice(0, 4).map((i) => i.message)
      },
      { status: 400 }
    );
  }

  try {
    if (validated.data.action === "followup") {
      const res = await orchestrateFollowUpQuestions(validated.data.assessment);
      return NextResponse.json({
        sourceMode: "live_gemini",
        modelUsed: res.modelUsed,
        ...res.data
      });
    }

    const res = await orchestrateCareerDiscovery(validated.data.assessment);
    return NextResponse.json({
      sourceMode: "live_gemini",
      modelUsed: res.modelUsed,
      analystSummary: res.analystSummary,
      recommendations: res.recommendations
    });
  } catch (err) {
    if (err instanceof GeminiClientError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unexpected server error during career discovery.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
