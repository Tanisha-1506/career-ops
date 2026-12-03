import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { AssessmentDataSchema } from "@/lib/validation/schemas";
import { CURATED_OPPORTUNITIES } from "@/lib/domain/opportunities-catalog";
import { evaluateDeterministicOpportunityReadiness } from "@/lib/domain/intelligence";
import { orchestrateOpportunityReadiness } from "@/lib/ai/orchestrator";
import {
  GeminiClientError,
  searchGroundedOpportunities
} from "@/lib/ai/gemini-client";
import {
  checkRateLimit,
  enforcePayloadSize,
  isSafeExternalUrl,
  sanitizeUntrustedText
} from "@/lib/security/guardrails";
import { OpportunityItem } from "@/types/career-ops";

const OpportunityRequestSchema = z.object({
  assessment: AssessmentDataSchema,
  demonstratedSkills: z.array(z.string().max(100)).max(40).default([]),
  careerGoal: z.string().max(160).nullable(),
  includeLiveSearch: z.boolean().default(false),
  searchQuery: z.string().max(140).optional()
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local-client";
  const rl = checkRateLimit(`opportunities:${ip}`);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Rate limit exceeded. Please wait briefly.", code: "RATE_LIMITED" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const rawBody = await req.text();
  if (!enforcePayloadSize(rawBody, 48_000)) {
    return NextResponse.json(
      { error: "Payload too large.", code: "PAYLOAD_TOO_LARGE" },
      { status: 413 }
    );
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON.", code: "INVALID_INPUT" }, { status: 400 });
  }

  const validated = OpportunityRequestSchema.safeParse(parsedBody);
  if (!validated.success) {
    return NextResponse.json(
      { error: "Invalid opportunity query.", code: "INVALID_INPUT" },
      { status: 400 }
    );
  }

  const { assessment, demonstratedSkills, careerGoal, includeLiveSearch, searchQuery } =
    validated.data;

  let liveGroundedItems: OpportunityItem[] = [];
  let groundingNote = "Showing curated official portals and labelled sample entries.";

  if (includeLiveSearch) {
    const fallbackTopic =
      (careerGoal ?? assessment.interests.slice(0, 2).join(" ")) || "student";
    const query = sanitizeUntrustedText(
      searchQuery?.trim() || `${fallbackTopic} ${assessment.location || "India"}`,
      140
    );
    const grounded = await searchGroundedOpportunities(query);
    groundingNote = grounded.note;

    if (grounded.supported && grounded.items.length > 0) {
      const checkedAt = new Date().toISOString();
      liveGroundedItems = grounded.items
        .filter((item) => isSafeExternalUrl(item.url))
        .map((item, idx) => ({
          id: `opp-live-grounded-${idx}-${Buffer.from(item.url).toString("base64url").slice(0, 10)}`,
          title: sanitizeUntrustedText(item.title, 160),
          provider: new URL(item.url).hostname.replace(/^www\./, ""),
          category: "educational_event" as const,
          domains: ["technology"],
          sourceUrl: item.url,
          deadline: "unknown",
          recordKind: "recurring_opportunity" as const,
          region: "Global",
          expiresAt: null,
          knownEligibility: {
            summary:
              "Retrieved via live web grounding — verify exact eligibility and cycle dates on the linked page.",
            isKnown: false
          },
          sourceVerifiedAt: checkedAt,
          verificationStatus: "live_search_unverified_details" as const,
          provenanceLabel: "Live Search Grounded Link (Verify Eligibility & Dates on Source)",
          relevantSkills: assessment.existingSkills.slice(0, 3).map((s) => s.name),
          preparationRequirements: [
            "Open the official link to confirm current cycle dates and eligibility rules",
            "Cross-check submission artifacts against your active roadmap milestones"
          ]
        }));
    }
  }

  const targetPool = [...liveGroundedItems, ...CURATED_OPPORTUNITIES].slice(0, 12);

  try {
    const readiness = await orchestrateOpportunityReadiness({
      assessment,
      careerGoal,
      opportunities: targetPool
    });

    return NextResponse.json({
      sourceMode: "live_gemini",
      modelUsed: readiness.modelUsed,
      groundingNote,
      liveGroundedItems,
      radarSummary: readiness.data.radarSummary,
      matches: readiness.data.matches
    });
  } catch (err) {
    const detMap = evaluateDeterministicOpportunityReadiness(
      assessment,
      demonstratedSkills,
      targetPool
    );
    const deterministicMatches = Object.entries(detMap).map(([opportunityId, m]) => ({
      opportunityId,
      ...m
    }));

    if (err instanceof GeminiClientError) {
      return NextResponse.json(
        {
          error: err.message,
          code: err.code,
          sourceMode: "deterministic_offline",
          groundingNote,
          liveGroundedItems,
          radarSummary:
            "Computed deterministic skill-overlap readiness offline while live Gemini API is unavailable.",
          matches: deterministicMatches
        },
        { status: err.statusCode }
      );
    }
    return NextResponse.json(
      { error: "Unexpected error analysing opportunities.", code: "INTERNAL_ERROR" },
      { status: 500 }
    );
  }
}
