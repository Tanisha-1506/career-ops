"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  GitPullRequest,
  HelpCircle,
  Loader2,
  Radar,
  Search,
  ShieldAlert,
  Sparkles,
  XCircle
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useCareerOps } from "@/components/providers/career-ops-provider";
import { CURATED_OPPORTUNITIES } from "@/lib/domain/opportunities-catalog";
import { evaluateOpportunityEligibility } from "@/lib/domain/career-engine";
import {
  evaluateDeterministicOpportunityReadiness,
  generateDeterministicRevisionProposal
} from "@/lib/domain/intelligence";
import { OpportunityCategory, OpportunityItem } from "@/types/career-ops";

const KIND_LABELS: Record<OpportunityItem["recordKind"], string> = {
  recurring_opportunity: "Recurring Program",
  reference_portal: "Official Directory / Portal",
  demo_sample: "Demo Fixture"
};

export default function OpportunitiesPage() {
  const router = useRouter();
  const { twin, isHydrating, aiStatus, updateTwin } = useCareerOps();

  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [eligFilter, setEligFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [liveGrounded, setLiveGrounded] = useState<OpportunityItem[]>([]);
  const [radarNote, setRadarNote] = useState<string | null>(null);
  const [analysing, setAnalysing] = useState(false);
  const [proposingOppId, setProposingOppId] = useState<string | null>(null);

  const allOpportunities = useMemo(
    () => [...liveGrounded, ...CURATED_OPPORTUNITIES],
    [liveGrounded]
  );

  if (isHydrating || !twin) {
    return (
      <AppShell>
        <div className="py-16 flex items-center justify-center text-muted text-sm gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading Opportunity Radar...
        </div>
      </AppShell>
    );
  }

  const selectedCareer = twin.recommendations.find(
    (r) => r.id === twin.selectedCareerId
  );
  const careerGoal =
    selectedCareer?.careerName ?? twin.activeRoadmap?.careerGoal ?? null;

  const filtered = allOpportunities.filter((opp) => {
    if (categoryFilter !== "all" && opp.category !== categoryFilter) return false;
    const elig = evaluateOpportunityEligibility(opp, twin.assessment);
    if (eligFilter !== "all" && elig.status !== eligFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const hay = `${opp.title} ${opp.provider} ${opp.relevantSkills.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleRunDeterministicReadiness = async () => {
    const detMap = evaluateDeterministicOpportunityReadiness(
      twin.assessment,
      twin.demonstratedCompetencies.map((c) => c.skill),
      allOpportunities
    );
    await updateTwin((prev) => ({
      ...prev,
      opportunityReadinessCache: {
        ...prev.opportunityReadinessCache,
        ...detMap
      }
    }));
    setRadarNote(
      "Computed deterministic skill & stage readiness across all listed programs and official portals."
    );
  };

  const handleRunLiveAnalysis = async (includeLiveSearch: boolean) => {
    if (!aiStatus.verifiedLive && !includeLiveSearch) {
      await handleRunDeterministicReadiness();
      return;
    }

    setAnalysing(true);
    setRadarNote(null);
    try {
      const res = await fetch("/api/ai/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assessment: twin.assessment,
          demonstratedSkills: twin.demonstratedCompetencies.map((c) => c.skill),
          careerGoal,
          includeLiveSearch,
          searchQuery
        })
      });
      const data = await res.json();

      if (Array.isArray(data.liveGroundedItems) && data.liveGroundedItems.length > 0) {
        setLiveGrounded(data.liveGroundedItems);
      }

      if (Array.isArray(data.matches)) {
        await updateTwin((prev) => {
          const nextCache = { ...prev.opportunityReadinessCache };
          const mode =
            data.sourceMode === "live_gemini" ? "live_gemini" : "deterministic_offline";
          for (const m of data.matches) {
            nextCache[m.opportunityId] = {
              personalisedRelevanceExplanation: m.personalisedRelevanceExplanation,
              readinessLevel: m.readinessLevel,
              missingSkills: m.missingSkills,
              recommendedPrepTasks: m.recommendedPrepTasks,
              sourceMode: mode
            };
          }
          return { ...prev, opportunityReadinessCache: nextCache };
        });
      }

      if (!res.ok) {
        setRadarNote(
          `${data.error || "Live Gemini unavailable."} Applied deterministic skill-overlap readiness instead.`
        );
        return;
      }

      setRadarNote(`${data.groundingNote} · ${data.radarSummary}`);
    } catch {
      await handleRunDeterministicReadiness();
    } finally {
      setAnalysing(false);
    }
  };

  const toggleSaveOpportunity = async (oppId: string) => {
    await updateTwin((prev) => {
      const exists = prev.savedOpportunityIds.includes(oppId);
      return {
        ...prev,
        savedOpportunityIds: exists
          ? prev.savedOpportunityIds.filter((id) => id !== oppId)
          : [...prev.savedOpportunityIds, oppId]
      };
    });
  };

  const handleProposePrepToRoadmap = async (opp: OpportunityItem) => {
    if (!twin.activeRoadmap) {
      setRadarNote(
        "Select a pathway and generate an active roadmap first before proposing opportunity prep tasks."
      );
      return;
    }

    setProposingOppId(opp.id);
    const cached = twin.opportunityReadinessCache[opp.id];
    const prepTasks =
      cached?.recommendedPrepTasks ?? opp.preparationRequirements.slice(0, 2);
    const reason = `Prepare for opportunity: ${opp.title} (${opp.provider})`;
    const now = new Date().toISOString();

    try {
      if (!aiStatus.verifiedLive) {
        const proposal = generateDeterministicRevisionProposal(
          twin.activeRoadmap,
          twin.activeRoadmap.weeklyHoursTarget,
          reason,
          prepTasks
        );
        await updateTwin((prev) => ({
          ...prev,
          proposals: [proposal, ...prev.proposals],
          progressEvents: [
            {
              id: `evt-opp-prop-${Date.now()}`,
              timestamp: now,
              type: "proposal_created",
              summary: `Proposed adding "${opp.title}" preparation tasks to roadmap (awaiting approval).`
            },
            ...prev.progressEvents
          ]
        }));
        router.push("/roadmap");
        return;
      }

      const res = await fetch("/api/ai/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "revise",
          assessment: twin.assessment,
          currentRoadmap: twin.activeRoadmap,
          newWeeklyHours: twin.activeRoadmap.weeklyHoursTarget,
          updatedConstraints: twin.assessment.constraints,
          revisionReason: reason,
          extraPreparationTasks: prepTasks
        })
      });
      const data = await res.json();
      const proposal = res.ok
        ? data.proposal
        : generateDeterministicRevisionProposal(
            twin.activeRoadmap,
            twin.activeRoadmap.weeklyHoursTarget,
            reason,
            prepTasks
          );

      await updateTwin((prev) => ({
        ...prev,
        proposals: [proposal, ...prev.proposals],
        progressEvents: [
          {
            id: `evt-opp-prop-${Date.now()}`,
            timestamp: now,
            type: "proposal_created",
            summary: `Created roadmap revision proposal for "${opp.title}" preparation.`
          },
          ...prev.progressEvents
        ]
      }));
      router.push("/roadmap");
    } finally {
      setProposingOppId(null);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Opportunity Radar</h1>
            <p className="text-sm text-muted mt-1">
              Distinguishes recurring programs, official scholarship directories, live grounded web links, and labelled demo samples—never inventing deadlines.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleRunLiveAnalysis(false)}
              disabled={analysing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-semibold"
            >
              {analysing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
              )}
              Evaluate Readiness
            </button>
            {aiStatus.verifiedLive && (
              <button
                type="button"
                onClick={() => handleRunLiveAnalysis(true)}
                disabled={analysing}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cta text-cta-foreground text-xs font-semibold"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                Live Grounded Search
              </button>
            )}
          </div>
        </div>

        {/* Provenance Legend */}
        <div className="p-3.5 rounded-xl border border-border bg-surface flex flex-wrap items-center gap-3 text-xs">
          <span className="font-semibold">Provenance Legend:</span>
          <span className="px-2 py-0.5 rounded bg-success-subtle text-success font-semibold">
            Verified Official Portal
          </span>
          <span className="px-2 py-0.5 rounded bg-elevated text-accent font-semibold">
            Official Directory (Check Scheme Windows)
          </span>
          <span className="px-2 py-0.5 rounded bg-cta-subtle text-cta-text font-semibold">
            Demo Fixture
          </span>
        </div>

        {radarNote && (
          <div
            role="status"
            aria-live="polite"
            className="p-4 rounded-xl border border-border bg-elevated text-xs text-foreground"
          >
            {radarNote}
          </div>
        )}

        {/* Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by keyword, skill, or provider..."
            aria-label="Filter opportunities by keyword"
            className="px-3 py-2 rounded-lg border border-border bg-surface text-xs"
          />

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="px-3 py-2 rounded-lg border border-border bg-surface text-xs"
          >
            <option value="all">All Categories</option>
            {(
              [
                "scholarship",
                "educational_event",
                "official_portal",
                "hackathon",
                "buildathon",
                "internship",
                "fellowship",
                "workshop",
                "coding_competition",
                "research"
              ] as OpportunityCategory[]
            ).map((cat) => (
              <option key={cat} value={cat}>
                {cat.replace("_", " ").toUpperCase()}
              </option>
            ))}
          </select>

          <select
            value={eligFilter}
            onChange={(e) => setEligFilter(e.target.value)}
            aria-label="Filter by deterministic eligibility"
            className="px-3 py-2 rounded-lg border border-border bg-surface text-xs"
          >
            <option value="all">All Eligibility States</option>
            <option value="eligible">Eligible (Matches Known Rules)</option>
            <option value="unknown">Unknown (Verify on Portal)</option>
            <option value="ineligible">Ineligible (Stage Mismatch)</option>
          </select>
        </div>

        {/* Opportunity Cards */}
        <div className="space-y-4">
          {filtered.map((opp) => {
            const elig = evaluateOpportunityEligibility(opp, twin.assessment);
            const readiness = twin.opportunityReadinessCache[opp.id];
            const isSaved = twin.savedOpportunityIds.includes(opp.id);

            return (
              <article
                key={opp.id}
                className="p-5 sm:p-6 rounded-xl border border-border bg-surface space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold ${
                          opp.verificationStatus === "verified_official_portal"
                            ? "bg-success-subtle text-success"
                            : opp.verificationStatus === "live_search_unverified_details"
                            ? "bg-elevated text-accent"
                            : "bg-cta-subtle text-cta-text"
                        }`}
                      >
                        {opp.provenanceLabel}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-elevated text-foreground font-medium">
                        {KIND_LABELS[opp.recordKind]}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold ${
                          elig.status === "eligible"
                            ? "bg-success-subtle text-success"
                            : elig.status === "ineligible"
                            ? "bg-danger-subtle text-danger"
                            : "bg-elevated text-muted"
                        }`}
                      >
                        {elig.status === "eligible" ? (
                          <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        ) : elig.status === "ineligible" ? (
                          <XCircle className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <HelpCircle className="w-3 h-3" aria-hidden="true" />
                        )}
                        Eligibility: {elig.status}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold">{opp.title}</h2>
                    <div className="text-xs text-muted">
                      Provider: <strong className="text-foreground">{opp.provider}</strong> ·
                      Deadline:{" "}
                      <code className="px-1.5 py-0.5 rounded bg-elevated font-mono">
                        {opp.deadline}
                      </code>
                      {opp.sourceVerifiedAt && (
                        <span>
                          {" "}
                          · Source checked{" "}
                          {new Date(opp.sourceVerifiedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      aria-pressed={isSaved}
                      onClick={() => toggleSaveOpportunity(opp.id)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                        isSaved
                          ? "border-accent bg-elevated text-accent"
                          : "border-border bg-background text-muted hover:text-foreground"
                      }`}
                    >
                      <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                      {isSaved ? "Bookmarked" : "Bookmark"}
                    </button>
                    <a
                      href={opp.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-accent text-accent-foreground text-xs font-semibold hover:opacity-95"
                    >
                      Official Destination <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-lg bg-background border border-border space-y-1.5">
                    <div className="font-semibold">Eligibility Reasoning</div>
                    <p className="text-muted">{opp.knownEligibility.summary}</p>
                    <p className="text-[11px] font-medium text-accent">
                      {elig.reasons.join(" ")}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-lg bg-background border border-border space-y-1.5">
                    <div className="font-semibold">Preparation Requirements</div>
                    <ul className="list-disc list-inside text-muted space-y-1">
                      {opp.preparationRequirements.map((req, idx) => (
                        <li key={idx}>{req}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {readiness && (
                  <div className="p-3.5 rounded-lg bg-elevated/80 border border-secondary/30 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-accent">
                        Readiness: {readiness.readinessLevel.replace(/_/g, " ")}
                      </span>
                      <span className="text-[10px] text-muted">
                        {readiness.sourceMode === "live_gemini"
                          ? "Live Gemini"
                          : "Deterministic Check"}
                      </span>
                    </div>
                    <p className="text-foreground">
                      {readiness.personalisedRelevanceExplanation}
                    </p>
                    {readiness.missingSkills.length > 0 && (
                      <p className="text-muted">
                        <strong>Missing skills:</strong>{" "}
                        {readiness.missingSkills.join(", ")}
                      </p>
                    )}
                  </div>
                )}

                <div className="pt-2 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap gap-1.5">
                    {opp.relevantSkills.map((sk) => (
                      <span
                        key={sk}
                        className="px-2 py-0.5 rounded bg-elevated text-foreground text-[11px] font-medium"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleProposePrepToRoadmap(opp)}
                    disabled={proposingOppId === opp.id}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cta text-cta-foreground font-semibold"
                  >
                    <GitPullRequest className="w-3.5 h-3.5" aria-hidden="true" />
                    {proposingOppId === opp.id
                      ? "Drafting Proposal..."
                      : "Propose Prep Tasks to Roadmap"}
                  </button>
                </div>
              </article>
            );
          })}

          {filtered.length === 0 && (
            <div className="p-8 rounded-xl border border-border bg-surface text-center text-sm text-muted">
              <Radar className="w-6 h-6 mx-auto mb-2 text-muted" aria-hidden="true" />
              No opportunities match the current filter combination.
            </div>
          )}
        </div>

        <div className="p-3.5 rounded-xl border border-border bg-elevated/60 flex items-start gap-2 text-[11px] text-muted">
          <ShieldAlert className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            External Trust Policy: External pages are untrusted sources. Career Ops never auto-submits applications or guarantees selection.
          </span>
        </div>
      </div>
    </AppShell>
  );
}
