import { NextResponse } from "next/server";
import {
  GeminiClientError,
  getServerGeminiApiKey,
  resolveAccessibleGeminiModel
} from "@/lib/ai/gemini-client";

export async function GET() {
  const key = getServerGeminiApiKey();
  if (!key) {
    return NextResponse.json({
      configured: false,
      verifiedLive: false,
      selectedModel: null,
      availableModels: [],
      searchGroundingEnabled: process.env.ENABLE_GEMINI_SEARCH_GROUNDING !== "false",
      message:
        "GEMINI_API_KEY is not configured on the server (.env.local). Live AI calls are unavailable; explicitly labelled Offline Demonstration Mode remains available."
    });
  }

  try {
    const { selectedModel, availableModels } = await resolveAccessibleGeminiModel(key);
    return NextResponse.json({
      configured: true,
      verifiedLive: true,
      selectedModel,
      availableModels: availableModels.slice(0, 12),
      searchGroundingEnabled: process.env.ENABLE_GEMINI_SEARCH_GROUNDING !== "false",
      message: `Verified live server-side Gemini access (${selectedModel}).`
    });
  } catch (err) {
    const message =
      err instanceof GeminiClientError
        ? err.message
        : "Failed to verify Gemini API connectivity.";
    return NextResponse.json(
      {
        configured: true,
        verifiedLive: false,
        selectedModel: null,
        availableModels: [],
        searchGroundingEnabled: false,
        message
      },
      { status: 200 }
    );
  }
}
