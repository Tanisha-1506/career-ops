import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  AssessmentDataSchema,
  CareerDomainSchema,
  CareerRoadmapSchema
} from "@/lib/validation/schemas";
import {
  orchestrateRoadmapGeneration,
  orchestrateRoadmapRevision
} from "@/lib/ai/orchestrator";
import { GeminiClientError } from "@/lib/ai/gemini-client";
import { checkRateLimit, enforcePayloadSize } from "@/lib/security/guardrails";

const RoadmapGenerateSchema = z.object({
  action: z.literal("generate"),
  assessment: AssessmentDataSchema,
  selectedCareer: z.object({
    careerName: z.string().min(2).max(120),
    domain: CareerDomainSchema,
    potentialSkillGaps: z.array(z.string().max(200)).max(10),
    prerequisites: z.array(z.string().max(200)).max(10)
  })
});

const RoadmapReviseSchema = z.object({
  action: z.literal("revise"),
  assessment: AssessmentDataSchema,
  currentRoadmap: CareerRoadmapSchema,
  newWeeklyHours: z.number().min(1).max(60),
  updatedConstraints: z.array(z.string().max(160)).max(20),
  revisionReason: z.string().min(3).max(300),
  extraPreparationTasks: z.array(z.string().max(200)).max(6).optional()
});

const RoadmapRequestSchema = z.discriminatedUnion("action", [
  RoadmapGenerateSchema,
  RoadmapReviseSchema
]);

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local-client";
  const rl = checkRateLimit(`roadmap:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait briefly before retrying.", code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const rawBody = await req.text();
  if (!enforcePayloadSize(rawBody, 96_000)) {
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

  const validated = RoadmapRequestSchema.safeParse(parsedBody);
  if (!validated.success) {
    return NextResponse.json(
      {
        error: "Invalid roadmap request payload.",
        code: "INVALID_INPUT",
        details: validated.error.issues.slice(0, 4).map((i) => i.message)
      },
      { status: 400 }
    );
  }

  try {
    if (validated.data.action === "generate") {
      const res = await orchestrateRoadmapGeneration({
        assessment: validated.data.assessment,
        selectedCareer: validated.data.selectedCareer
      });
      return NextResponse.json({
        sourceMode: "live_gemini",
        modelUsed: res.modelUsed,
        roadmap: res.roadmap
      });
    }

    const res = await orchestrateRoadmapRevision({
      assessment: validated.data.assessment,
      currentRoadmap: validated.data.currentRoadmap,
      newWeeklyHours: validated.data.newWeeklyHours,
      updatedConstraints: validated.data.updatedConstraints,
      revisionReason: validated.data.revisionReason,
      extraPreparationTasks: validated.data.extraPreparationTasks
    });

    return NextResponse.json({
      sourceMode: "live_gemini",
      modelUsed: res.modelUsed,
      proposal: res.proposal
    });
  } catch (err) {
    if (err instanceof GeminiClientError) {
      return NextResponse.json(
        { error: err.message, code: err.code },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unexpected server error during roadmap orchestration.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
