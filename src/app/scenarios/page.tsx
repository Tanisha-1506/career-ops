"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  GitPullRequest,
  Info,
  Loader2
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useCareerOps } from "@/components/providers/career-ops-provider";
import { simulateCareerScenario } from "@/lib/domain/scenario-lab";
import { generateDeterministicRevisionProposal } from "@/lib/domain/intelligence";
import { LearningBudget } from "@/types/career-ops";

export default function ScenariosPage() {
  const router = useRouter();
  const { twin, isHydrating, updateTwin } = useCareerOps();

  const [weeklyHours, setWeeklyHours] = useState<number | null>(null);
  const [pauseWeeks, setPauseWeeks] = useState<number>(0);
  const [budget, setBudget] = useState<LearningBudget | null>(null);
  const [altCareerId, setAltCareerId] = useState<string>("");
  const [extraPrepHours, setExtraPrepHours] = useState<number>(0);
  const [extraPrepLabel, setExtraPrepLabel] = useState<string>(
    "Science exhibition / scholarship prep"
  );

  const effectiveHours =
    weeklyHours ?? twin?.activeRoadmap?.weeklyHoursTarget ?? twin?.assessment.weeklyHoursAvailable ?? 6;
  const effectiveBudget = budget ?? twin?.assessment.learningBudget ?? "free_only";

  const simulation = useMemo(() => {
    if (!twin) return null;
    return simulateCareerScenario(twin, {
      weeklyHours: effectiveHours,
      pauseWeeks,
      budget: effectiveBudget,
      alternativeCareerId: altCareerId || null,
      extraPrepHours,
      extraPrepLabel
    });
  }, [
    altCareerId,
    effectiveBudget,
    effectiveHours,
    extraPrepHours,
    extraPrepLabel,
    pauseWeeks,
    twin
  ]);

  if (isHydrating || !twin || !simulation) {
    return (
      <AppShell>
        <div className="py-16 flex items-center justify-center text-muted text-sm gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading Scenario Lab...
        </div>
      </AppShell>
    );
  }

  const handleConvertToProposal = async () => {
    if (!twin.activeRoadmap) {
      router.push("/discover");
      return;
    }

    const extraTasks =
      extraPrepHours > 0
        ? [`${extraPrepLabel || "Targeted preparation"} (${extraPrepHours}h)`]
        : [];
    const proposal = generateDeterministicRevisionProposal(
      twin.activeRoadmap,
      effectiveHours,
      `Scenario Lab simulation: ${simulation.scenarioSummary}`,
      extraTasks
    );

    await updateTwin((prev) => ({
      ...prev,
      proposals: [proposal, ...prev.proposals],
      progressEvents: [
        {
          id: `evt-scen-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: "proposal_created",
          summary: `Created roadmap revision proposal from Scenario Lab (${simulation.scenarioSummary}).`
        },
        ...prev.progressEvents
      ]
    }));

    router.push("/roadmap");
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-elevated text-accent text-xs font-semibold mb-2">
              <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
              Isolated Sandbox — Active Roadmap Untouched
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              CareerOps Scenario Lab
            </h1>
            <p className="text-sm text-muted mt-1">
              Explore hypothetical board-exam pauses, study-hour changes, stream switches, or opportunity prep using transparent deterministic arithmetic.
            </p>
          </div>

          {twin.activeRoadmap && (
            <button
              type="button"
              onClick={handleConvertToProposal}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-cta text-cta-foreground font-semibold text-xs hover:opacity-95 shrink-0"
            >
              <GitPullRequest className="w-4 h-4" aria-hidden="true" />
              Convert Scenario into Revision Proposal
            </button>
          )}
        </div>

        {!twin.activeRoadmap && (
          <div className="p-4 rounded-xl border border-border bg-elevated/70 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span>
              Tip: Select a pathway in <strong>Discover</strong> first to simulate exact remaining hours against a live roadmap.
            </span>
            <Link
              href="/discover"
              className="px-3.5 py-1.5 rounded-lg bg-accent text-accent-foreground font-semibold inline-flex items-center gap-1"
            >
              Go to Discover <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Controls Column */}
          <section
            aria-label="Scenario Controls"
            className="lg:col-span-5 p-5 sm:p-6 rounded-xl border border-border bg-surface space-y-5 text-xs"
          >
            <h2 className="text-sm font-bold text-foreground">
              Adjust What-If Parameters
            </h2>

            <div>
              <label className="block font-semibold mb-1.5" htmlFor="sim-hours">
                Hypothetical Weekly Study Hours:{" "}
                <span className="text-accent">{effectiveHours} hrs/week</span>
                {effectiveHours === 0 && " (Full Study Pause)"}
              </label>
              <input
                id="sim-hours"
                type="range"
                min={0}
                max={35}
                value={effectiveHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value))}
                className="w-full accent-[#2B4C7E]"
              />
              <div className="flex justify-between text-[11px] text-muted mt-1">
                <span>0h (Exam Pause)</span>
                <span>6h (School Safe)</span>
                <span>15h+</span>
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1.5" htmlFor="sim-pause">
                Temporary Exam / Break Pause:{" "}
                <span className="text-accent">{pauseWeeks} week(s)</span>
              </label>
              <input
                id="sim-pause"
                type="range"
                min={0}
                max={12}
                value={pauseWeeks}
                onChange={(e) => setPauseWeeks(Number(e.target.value))}
                className="w-full accent-[#4A6FA5]"
              />
            </div>

            <div>
              <label className="block font-semibold mb-1.5" htmlFor="sim-alt">
                Compare Alternative Stream / Pathway
              </label>
              <select
                id="sim-alt"
                value={altCareerId}
                onChange={(e) => setAltCareerId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              >
                <option value="">Keep current direction</option>
                {twin.recommendations.map((rec) => (
                  <option key={rec.id} value={rec.id}>
                    {rec.careerName} ({rec.domain.replace("_", " ")})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold mb-1.5" htmlFor="sim-budget">
                Learning Budget Constraint
              </label>
              <select
                id="sim-budget"
                value={effectiveBudget}
                onChange={(e) => setBudget(e.target.value as LearningBudget)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
              >
                <option value="free_only">Free resources only (₹0)</option>
                <option value="low_under_2000_inr">Low budget (under ₹2,000)</option>
                <option value="moderate">Moderate budget</option>
                <option value="flexible">Flexible</option>
              </select>
            </div>

            <div className="pt-2 border-t border-border space-y-2">
              <label className="block font-semibold" htmlFor="sim-prep-hrs">
                Add Scholarship / Exhibition / Internship Prep:{" "}
                <span className="text-accent">+{extraPrepHours} hrs</span>
              </label>
              <input
                id="sim-prep-hrs"
                type="range"
                min={0}
                max={20}
                step={2}
                value={extraPrepHours}
                onChange={(e) => setExtraPrepHours(Number(e.target.value))}
                className="w-full accent-[#E07A5F]"
              />
              {extraPrepHours > 0 && (
                <input
                  type="text"
                  aria-label="Preparation focus label"
                  value={extraPrepLabel}
                  onChange={(e) => setExtraPrepLabel(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-border bg-background text-xs"
                />
              )}
            </div>
          </section>

          {/* Simulation Output Column */}
          <section
            aria-label="Simulation Results"
            aria-live="polite"
            className="lg:col-span-7 space-y-4"
          >
            <div className="p-5 sm:p-6 rounded-xl border border-border bg-surface space-y-5">
              <div>
                <div className="text-xs font-semibold text-secondary uppercase tracking-wider">
                  Before vs. After Simulation
                </div>
                <h2 className="text-lg font-bold mt-1">
                  {simulation.scenarioSummary}
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-elevated/60 border border-border">
                  <div className="text-muted font-medium">Current Baseline</div>
                  <div className="text-xl font-bold mt-1">
                    {simulation.baselineRemainingHours}h remaining
                  </div>
                  <div className="text-muted mt-1">
                    Est. timeline:{" "}
                    <strong>
                      {simulation.baselineEstimatedWeeks === null
                        ? "Paused (0h/wk)"
                        : `${simulation.baselineEstimatedWeeks} week(s)`}
                    </strong>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-cta-subtle border border-cta/40">
                  <div className="text-cta-text font-semibold">Simulated Outcome</div>
                  <div className="text-xl font-bold mt-1 text-foreground">
                    {simulation.simulatedRemainingHours}h remaining
                  </div>
                  <div className="text-muted mt-1">
                    Est. timeline:{" "}
                    <strong className="text-foreground">
                      {simulation.simulatedEstimatedWeeks === null
                        ? "Paused until hours > 0"
                        : `${simulation.simulatedEstimatedWeeks} week(s)`}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Skill Reuse & New Requirements */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-lg bg-background border border-border space-y-1.5">
                  <div className="font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success" aria-hidden="true" />
                    Reusable Skills & Competencies ({simulation.skillOverlapCount})
                  </div>
                  <p className="text-muted">
                    {simulation.reusableCompetencies.length > 0
                      ? simulation.reusableCompetencies.join(", ")
                      : "Complete roadmap milestones or add existing skills to track transferable overlap."}
                  </p>
                </div>

                <div className="p-3.5 rounded-lg bg-background border border-border space-y-1.5">
                  <div className="font-semibold">Additional Requirements & Budget</div>
                  <p className="text-muted">
                    {simulation.additionalRequirements.length > 0
                      ? `New gaps: ${simulation.additionalRequirements.slice(0, 4).join(", ")}. `
                      : ""}
                    {simulation.budgetImplication}
                  </p>
                </div>
              </div>

              {/* Trade-offs & Transparent Assumptions */}
              <div className="space-y-3 text-xs pt-2 border-t border-border">
                <div>
                  <h3 className="font-semibold mb-1">Key Trade-Offs</h3>
                  <ul className="list-disc list-inside text-muted space-y-1">
                    {simulation.tradeOffs.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-lg bg-elevated/60 space-y-1">
                  <div className="font-semibold flex items-center gap-1.5 text-accent">
                    <Info className="w-3.5 h-3.5" aria-hidden="true" />
                    Transparent Simulation Assumptions
                  </div>
                  <ul className="list-disc list-inside text-muted space-y-0.5">
                    {simulation.assumptions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-muted pt-1">
                    {simulation.uncertaintyNote}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
