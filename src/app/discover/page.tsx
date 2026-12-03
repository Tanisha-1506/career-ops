"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Bookmark,
  Check,
  Columns,
  Compass,
  EyeOff,
  Info,
  Loader2,
  RefreshCw,
  Sparkles
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useCareerOps } from "@/components/providers/career-ops-provider";
import { CareerRecommendation } from "@/types/career-ops";
import { STAGE_LABELS } from "@/lib/domain/career-engine";
import {
  buildOfflineDemoRecommendations,
  buildOfflineDemoRoadmap,
  buildOfflineDemoWeeklyPlan
} from "@/lib/domain/demo-profiles";

const BAND_STYLES: Record<
  CareerRecommendation["suitabilityIndicator"]["band"],
  { label: string; className: string }
> = {
  strong_alignment: {
    label: "Strong Heuristic Alignment",
    className: "bg-success-subtle text-success"
  },
  promising_fit: {
    label: "Promising Pathway Fit",
    className: "bg-accent-subtle text-accent"
  },
  worth_exploring: {
    label: "Worth Exploring",
    className: "bg-elevated text-foreground"
  }
};

export default function DiscoverPage() {
  const router = useRouter();
  const { twin, isHydrating, aiStatus, updateTwin, loadDemoProfile } = useCareerOps();

  const [generatingRecs, setGeneratingRecs] = useState(false);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showRejected, setShowRejected] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  if (isHydrating || !twin) {
    return (
      <AppShell>
        <div className="py-16 flex items-center justify-center text-muted text-sm gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading Career Discovery...
        </div>
      </AppShell>
    );
  }

  const handleGenerateRecommendations = async (useOfflineFallback = false) => {
    setErrorBanner(null);
    setGeneratingRecs(true);
    const now = new Date().toISOString();
    try {
      if (useOfflineFallback) {
        const offline = buildOfflineDemoRecommendations(twin.assessment);
        await updateTwin((prev) => ({
          ...prev,
          recommendations: offline.recommendations,
          analystSummary: offline.analystSummary,
          progressEvents: [
            {
              id: `evt-${Date.now()}`,
              timestamp: now,
              type: "assessment_completed",
              summary: `Generated ${offline.recommendations.length} career pathways (Labelled Offline Demo Engine).`
            },
            ...prev.progressEvents
          ]
        }));
        return;
      }

      const res = await fetch("/api/ai/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "recommendations",
          assessment: twin.assessment
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(
          data.error ||
            "Live Gemini career discovery unavailable. Configure GEMINI_API_KEY or generate using the labelled Offline Demo Engine."
        );
        return;
      }

      await updateTwin((prev) => ({
        ...prev,
        recommendations: data.recommendations,
        analystSummary: data.analystSummary,
        progressEvents: [
          {
            id: `evt-${Date.now()}`,
            timestamp: now,
            type: "assessment_completed",
            summary: `Generated ${data.recommendations.length} live Gemini career recommendations (${data.modelUsed}).`
          },
          ...prev.progressEvents
        ]
      }));
    } catch {
      setErrorBanner("Network error calling career discovery API.");
    } finally {
      setGeneratingRecs(false);
    }
  };

  const handleSelectAndBuildRoadmap = async (
    rec: CareerRecommendation,
    useOfflineFallback = false
  ) => {
    setErrorBanner(null);
    setSelectingId(rec.id);
    const now = new Date().toISOString();

    try {
      if (useOfflineFallback || !aiStatus.verifiedLive) {
        const demoRoadmap = buildOfflineDemoRoadmap(
          rec.careerName,
          twin.assessment,
          rec.domain
        );
        await updateTwin((prev) => {
          const previousVersions = prev.activeRoadmap
            ? [prev.activeRoadmap, ...prev.roadmapVersions]
            : prev.roadmapVersions;
          const nextState = {
            ...prev,
            selectedCareerId: rec.id,
            recommendations: prev.recommendations.map((r) =>
              r.id === rec.id
                ? { ...r, status: "selected" as const }
                : r.status === "selected"
                ? { ...r, status: "shortlisted" as const }
                : r
            ),
            activeRoadmap: demoRoadmap,
            roadmapVersions: previousVersions,
            progressEvents: [
              {
                id: `evt-${Date.now()}`,
                timestamp: now,
                type: "career_selected" as const,
                summary: `Selected "${rec.careerName}" and generated ${demoRoadmap.versionLabel} roadmap (Offline Demo Engine).`
              },
              ...prev.progressEvents
            ]
          };
          return {
            ...nextState,
            weeklyPlan: buildOfflineDemoWeeklyPlan(nextState)
          };
        });
        router.push("/roadmap");
        return;
      }

      const res = await fetch("/api/ai/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate",
          assessment: twin.assessment,
          selectedCareer: {
            careerName: rec.careerName,
            domain: rec.domain,
            potentialSkillGaps: rec.potentialSkillGaps,
            prerequisites: rec.prerequisites
          }
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(
          `${data.error || "Live roadmap generation failed."} You can retry or generate an Offline Demo Roadmap.`
        );
        return;
      }

      await updateTwin((prev) => {
        const previousVersions = prev.activeRoadmap
          ? [prev.activeRoadmap, ...prev.roadmapVersions]
          : prev.roadmapVersions;
        const nextState = {
          ...prev,
          selectedCareerId: rec.id,
          recommendations: prev.recommendations.map((r) =>
            r.id === rec.id
              ? { ...r, status: "selected" as const }
              : r.status === "selected"
              ? { ...r, status: "shortlisted" as const }
              : r
          ),
          activeRoadmap: data.roadmap,
          roadmapVersions: previousVersions,
          progressEvents: [
            {
              id: `evt-${Date.now()}`,
              timestamp: now,
              type: "career_selected" as const,
              summary: `Selected "${rec.careerName}" and generated live Gemini roadmap (${data.modelUsed}).`
            },
            ...prev.progressEvents
          ]
        };
        return {
          ...nextState,
          weeklyPlan: buildOfflineDemoWeeklyPlan(nextState)
        };
      });
      router.push("/roadmap");
    } catch {
      setErrorBanner("Network error while generating roadmap.");
    } finally {
      setSelectingId(null);
    }
  };

  const setRecStatus = async (
    recId: string,
    status: CareerRecommendation["status"]
  ) => {
    await updateTwin((prev) => ({
      ...prev,
      recommendations: prev.recommendations.map((r) =>
        r.id === recId ? { ...r, status } : r
      )
    }));
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length < 3
        ? [...prev, id]
        : prev
    );
  };

  const visibleRecs = twin.recommendations.filter((r) =>
    showRejected ? true : r.status !== "rejected"
  );
  const comparedRecs = twin.recommendations.filter((r) => compareIds.includes(r.id));

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Career Discovery</h1>
            <p className="text-sm text-muted mt-1">
              Grounded pathways for <strong>{twin.displayName}</strong> (
              {STAGE_LABELS[twin.assessment.educationStage]} ·{" "}
              {twin.assessment.weeklyHoursAvailable}h/week). Compare options freely—you are never locked into a single choice.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {!aiStatus.verifiedLive && (
              <button
                type="button"
                onClick={() => handleGenerateRecommendations(true)}
                disabled={generatingRecs}
                className="px-3.5 py-2 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-medium"
              >
                {generatingRecs ? "Generating..." : "Generate (Labelled Offline Demo)"}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleGenerateRecommendations(false)}
              disabled={generatingRecs}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-medium disabled:opacity-60"
            >
              {generatingRecs ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              {twin.recommendations.length > 0
                ? "Refresh Live Gemini Pathways"
                : "Generate Live Gemini Pathways"}
            </button>
          </div>
        </div>

        {(twin.assessment.educationStage === "class_10" ||
          twin.assessment.educationStage === "intermediate") && (
          <div className="p-4 rounded-xl border border-accent/40 bg-accent-subtle text-xs flex items-start gap-2.5">
            <Info className="w-4 h-4 text-accent shrink-0 mt-0.5" />
            <span>
              <strong>Early-Stage Exploration Guidance:</strong> At your educational stage, treat these pathways as structured experiments to discover what subjects and activities energise you—not irreversible career commitments.
            </span>
          </div>
        )}

        {errorBanner && (
          <div className="p-4 rounded-xl border border-warning/50 bg-warning-subtle space-y-2.5 text-xs">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => handleGenerateRecommendations(true)}
              className="px-3.5 py-1.5 rounded-lg bg-surface border border-border font-medium"
            >
              Use Explicitly Labelled Offline Demo Recommendations
            </button>
          </div>
        )}

        {twin.analystSummary && (
          <div className="p-4 rounded-xl border border-border bg-surface text-xs leading-relaxed">
            <span className="font-semibold text-accent mr-1.5">Career Analyst Synthesis:</span>
            <span className="text-muted">{twin.analystSummary}</span>
          </div>
        )}

        {/* Side-by-Side Pathway Comparison Drawer */}
        {comparedRecs.length >= 2 && (
          <div className="p-5 rounded-xl border border-accent/50 bg-surface space-y-4 overflow-x-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Columns className="w-4 h-4 text-accent" />
                Side-by-Side Pathway Comparison ({comparedRecs.length})
              </h2>
              <button
                type="button"
                onClick={() => setCompareIds([])}
                className="text-xs text-muted hover:text-foreground"
              >
                Clear Comparison
              </button>
            </div>
            <table className="w-full text-xs border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="py-2 pr-4 text-muted font-medium w-36">Dimension</th>
                  {comparedRecs.map((c) => (
                    <th key={c.id} className="py-2 px-3 font-semibold">
                      {c.careerName}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border align-top">
                <tr>
                  <td className="py-2.5 pr-4 text-muted font-medium">Domain</td>
                  {comparedRecs.map((c) => (
                    <td key={c.id} className="py-2.5 px-3 capitalize">
                      {c.domain.replace("_", " ")}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-muted font-medium">Key Skill Gaps</td>
                  {comparedRecs.map((c) => (
                    <td key={c.id} className="py-2.5 px-3 text-muted">
                      {c.potentialSkillGaps.slice(0, 3).join(" · ")}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-muted font-medium">Trade-Offs</td>
                  {comparedRecs.map((c) => (
                    <td key={c.id} className="py-2.5 px-3 text-muted">
                      {c.challengesAndTradeOffs[0]}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-muted font-medium">First Exploration</td>
                  {comparedRecs.map((c) => (
                    <td key={c.id} className="py-2.5 px-3">
                      {c.suggestedExplorationActivity}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {/* Empty State */}
        {twin.recommendations.length === 0 ? (
          <div className="p-8 rounded-2xl border border-border bg-surface text-center max-w-2xl mx-auto space-y-4">
            <Compass className="w-8 h-8 text-accent mx-auto" />
            <h2 className="text-lg font-semibold">Ready to Analyse Your Career Pathways</h2>
            <p className="text-xs text-muted max-w-lg mx-auto leading-relaxed">
              Generate 3–5 tailored career pathways grounded in your {STAGE_LABELS[twin.assessment.educationStage]} profile, skills, constraints, and {twin.assessment.weeklyHoursAvailable}h/week schedule.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => handleGenerateRecommendations(false)}
                disabled={generatingRecs}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-accent-foreground text-xs font-medium"
              >
                <Sparkles className="w-4 h-4" />
                {generatingRecs ? "Generating..." : "Generate Live Gemini Pathways"}
              </button>
              <button
                type="button"
                onClick={() => handleGenerateRecommendations(true)}
                disabled={generatingRecs}
                className="px-4 py-2.5 rounded-lg border border-border bg-elevated hover:bg-border text-xs font-medium"
              >
                Use Labelled Offline Demo Engine
              </button>
              {!twin.assessmentCompleted && (
                <button
                  type="button"
                  onClick={() => loadDemoProfile()}
                  className="px-4 py-2.5 rounded-lg border border-border bg-background text-xs font-medium"
                >
                  Load 2nd-Yr Eng Demo Student
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>
                Showing {visibleRecs.length} of {twin.recommendations.length} pathways (check 2–3 cards to compare side-by-side)
              </span>
              {twin.recommendations.some((r) => r.status === "rejected") && (
                <button
                  type="button"
                  onClick={() => setShowRejected((v) => !v)}
                  className="text-accent hover:underline"
                >
                  {showRejected ? "Hide dismissed pathways" : "Show dismissed pathways"}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-5">
              {visibleRecs.map((rec) => {
                const band = BAND_STYLES[rec.suitabilityIndicator.band];
                const isSelected = twin.selectedCareerId === rec.id;
                const isCompared = compareIds.includes(rec.id);

                return (
                  <article
                    key={rec.id}
                    className={`p-6 rounded-xl border bg-surface space-y-4 transition-colors ${
                      isSelected ? "border-accent ring-1 ring-accent" : "border-border"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${band.className}`}>
                            {band.label}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-elevated text-[11px] text-muted capitalize">
                            {rec.domain.replace("_", " ")}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                              rec.sourceMode === "live_gemini"
                                ? "bg-success-subtle text-success"
                                : "bg-warning-subtle text-warning"
                            }`}
                          >
                            {rec.sourceMode === "live_gemini"
                              ? "Live Gemini Output"
                              : "Labelled Offline Demo Fixture"}
                          </span>
                          {rec.isExploratoryFraming && (
                            <span className="px-2 py-0.5 rounded bg-accent-subtle text-accent text-[10px] font-medium">
                              Exploratory Choice
                            </span>
                          )}
                        </div>
                        <h2 className="text-xl font-bold">{rec.careerName}</h2>
                        <p className="text-sm text-muted leading-relaxed">
                          {rec.conciseDescription}
                        </p>
                      </div>

                      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                        <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isCompared}
                            onChange={() => toggleCompare(rec.id)}
                            className="accent-[#8B5CF6]"
                          />
                          Compare
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setRecStatus(
                              rec.id,
                              rec.status === "shortlisted" ? "suggested" : "shortlisted"
                            )
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs ${
                            rec.status === "shortlisted"
                              ? "border-accent bg-accent-subtle text-accent"
                              : "border-border bg-background text-muted hover:text-foreground"
                          }`}
                        >
                          <Bookmark className="w-3.5 h-3.5" />
                          {rec.status === "shortlisted" ? "Shortlisted" : "Shortlist"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setRecStatus(rec.id, "rejected")}
                          aria-label={`Dismiss ${rec.careerName}`}
                          className="p-1.5 rounded-lg border border-border bg-background text-muted hover:text-danger"
                          title="Not interested — dismiss"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Heuristic Disclaimer & Contributing Factors */}
                    <div className="p-3.5 rounded-lg bg-elevated/50 text-xs space-y-1.5">
                      <div className="text-muted italic">{rec.suitabilityIndicator.disclaimer}</div>
                      <div>
                        <span className="font-semibold">Contributing Factors: </span>
                        <span className="text-muted">
                          {rec.suitabilityIndicator.contributingFactors.join(" · ")}
                        </span>
                      </div>
                    </div>

                    {/* Structured Breakdown Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                      <div>
                        <h3 className="font-semibold mb-1 text-foreground">Why It Fits You</h3>
                        <ul className="space-y-1 text-muted list-disc list-inside">
                          {rec.reasonsForSuitability.map((r, idx) => (
                            <li key={idx}>{r}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h3 className="font-semibold mb-1 text-foreground">Prerequisites & Skill Gaps</h3>
                        <p className="text-muted">
                          <strong>Prereqs:</strong> {rec.prerequisites.join(", ")}
                        </p>
                        <p className="text-muted mt-1">
                          <strong>Gaps to close:</strong> {rec.potentialSkillGaps.join(", ")}
                        </p>
                      </div>

                      <div>
                        <h3 className="font-semibold mb-1 text-foreground">Challenges & Trade-Offs</h3>
                        <ul className="space-y-1 text-muted list-disc list-inside">
                          {rec.challengesAndTradeOffs.map((c, idx) => (
                            <li key={idx}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-border text-xs">
                      <div>
                        <span className="font-semibold">Key Uncertainty to Test: </span>
                        <span className="text-muted">{rec.importantUncertainty}</span>
                        <div className="mt-1">
                          <span className="font-semibold">Alternative Adjacent Tracks: </span>
                          <span className="text-muted">{rec.alternativePathways.join(", ")}</span>
                        </div>
                      </div>
                      <div className="p-3 rounded-lg bg-background border border-border">
                        <span className="font-semibold text-accent block mb-0.5">
                          Suggested Low-Risk Exploration Activity:
                        </span>
                        <span className="text-muted">{rec.suggestedExplorationActivity}</span>
                      </div>
                    </div>

                    {/* Footer Action */}
                    <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                      <Link
                        href="/onboarding"
                        className="text-xs text-muted hover:text-foreground"
                      >
                        Need to refine assessment inputs?
                      </Link>
                      <div className="flex flex-wrap gap-2">
                        {!aiStatus.verifiedLive && (
                          <button
                            type="button"
                            onClick={() => handleSelectAndBuildRoadmap(rec, true)}
                            disabled={selectingId !== null}
                            className="px-3.5 py-2 rounded-lg border border-border bg-elevated hover:bg-border text-xs font-medium"
                          >
                            Select & Generate Offline Demo Roadmap
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleSelectAndBuildRoadmap(rec, false)}
                          disabled={selectingId !== null}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-medium hover:opacity-95 disabled:opacity-60"
                        >
                          {selectingId === rec.id ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Building Roadmap...
                            </>
                          ) : isSelected && twin.activeRoadmap ? (
                            <>
                              <Check className="w-3.5 h-3.5" /> Selected — Regenerate Roadmap
                            </>
                          ) : (
                            <>
                              Select Career & Build Roadmap <ArrowRight className="w-3.5 h-3.5" />
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
