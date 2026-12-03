import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { CareerDigitalTwinSchema } from "@/lib/validation/schemas";
import {
  orchestrateMentorChat,
  orchestrateWeeklyPlan
} from "@/lib/ai/orchestrator";
import { GeminiClientError } from "@/lib/ai/gemini-client";
import { checkRateLimit, enforcePayloadSize } from "@/lib/security/guardrails";

const MentorChatRequestSchema = z.object({
  action: z.literal("chat"),
  message: z.string().trim().min(1).max(1500),
  twin: CareerDigitalTwinSchema
});

const WeeklyPlanRequestSchema = z.object({
  action: z.literal("weekly_plan"),
  twin: CareerDigitalTwinSchema
});

const MentorRequestSchema = z.discriminatedUnion("action", [
  MentorChatRequestSchema,
  WeeklyPlanRequestSchema
]);

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local-client";
  const rl = checkRateLimit(`mentor:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait briefly.", code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const rawBody = await req.text();
  if (!enforcePayloadSize(rawBody, 128_000)) {
    return NextResponse.json(
      { error: "Payload exceeds size limit.", code: "PAYLOAD_TOO_LARGE" },
      { status: 413 }
    );
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON.", code: "INVALID_INPUT" }, { status: 400 });
  }

  const validated = MentorRequestSchema.safeParse(parsedBody);
  if (!validated.success) {
    return NextResponse.json(
      {
        error: "Invalid mentor request payload.",
        code: "INVALID_INPUT",
        details: validated.error.issues.slice(0, 4).map((i) => i.message)
      },
      { status: 400 }
    );
  }

  try {
    if (validated.data.action === "weekly_plan") {
      const res = await orchestrateWeeklyPlan(validated.data.twin);
      return NextResponse.json({
        sourceMode: "live_gemini",
        modelUsed: res.modelUsed,
        weeklyPlan: res.weeklyPlan
      });
    }

    const res = await orchestrateMentorChat({
      message: validated.data.message,
      twin: validated.data.twin
    });

    return NextResponse.json({
      sourceMode: "live_gemini",
      modelUsed: res.modelUsed,
      response: res.response
    });
  } catch (err) {
    if (err instanceof GeminiClientError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error in AI Career Mentor.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
