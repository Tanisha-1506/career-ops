"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Compass,
  Download,
  FileText,
  FlaskConical,
  GitPullRequest,
  Loader2,
  Map,
  Radar,
  RefreshCw,
  Sparkles,
  Zap
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useForge } from "@/components/providers/forge-provider";
import {
  calculateRoadmapProgress,
  computeMomentumStats,
  detectContextChangeAlerts,
  getDeterministicNextBestAction,
  STAGE_LABELS
} from "@/lib/domain/career-engine";
import {
  buildDeterministicWeeklyPlan,
  generateWeeklyPlanIcs
} from "@/lib/domain/weekly-scheduler";

function formatSourceBadge(mode: string): { label: string; className: string } {
  if (mode === "live_gemini") {
    return { label: "Live Gemini", className: "bg-success-subtle text-success" };
  }
  if (mode === "deterministic_offline") {
    return { label: "Deterministic Engine", className: "bg-elevated text-accent" };
  }
  return { label: "Demo Fixture", className: "bg-warning-subtle text-warning" };
}

export default function DashboardPage() {
  const { twin, isHydrating, aiStatus, updateTwin, loadDemoProfile } = useForge();
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [planNotice, setPlanNotice] = useState<string | null>(null);

  if (isHydrating || !twin) {
    return (
      <AppShell>
        <div className="py-16 flex items-center justify-center text-muted text-sm gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading Command Centre...
        </div>
      </AppShell>
    );
  }

  const selectedCareer = twin.recommendations.find(
    (r) => r.id === twin.selectedCareerId
  );
  const progress = calculateRoadmapProgress(twin.activeRoadmap);
  const momentum = computeMomentumStats(twin);
  const nextBestAction =
    twin.weeklyPlan?.nextBestAction ??
    getDeterministicNextBestAction(twin.activeRoadmap);
  const pendingProposals = twin.proposals.filter((p) => p.status === "pending");
  const contextAlerts = detectContextChangeAlerts(twin);

  const handleGenerateWeeklyPlan = async (forceDeterministic = false) => {
    setGeneratingPlan(true);
    setPlanNotice(null);
    const now = new Date().toISOString();
    try {
      if (forceDeterministic || !aiStatus.verifiedLive) {
        const detPlan = buildDeterministicWeeklyPlan(twin);
        await updateTwin((prev) => ({
          ...prev,
          weeklyPlan: detPlan,
          progressEvents: [
            {
              id: `evt-${Date.now()}`,
              timestamp: now,
              type: "weekly_plan_generated",
              summary: detPlan.isPaused
                ? "Activated 0h/week study pause in Weekly Planner."
                : `Generated deterministic weekly plan (${detPlan.allocatedHoursTotal}h / ${detPlan.availableHoursBudget}h budget).`
            },
            ...prev.progressEvents
          ]
        }));
        return;
      }

      const res = await fetch("/api/ai/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "weekly_plan", twin })
      });
      const data = await res.json();
      if (!res.ok) {
        setPlanNotice(
          data.error || "Live AI unavailable; scheduled via Deterministic Weekly Planner."
        );
        const fallback = buildDeterministicWeeklyPlan(twin);
        await updateTwin((prev) => ({ ...prev, weeklyPlan: fallback }));
        return;
      }

      await updateTwin((prev) => ({
        ...prev,
        weeklyPlan: data.weeklyPlan,
        progressEvents: [
          {
            id: `evt-${Date.now()}`,
            timestamp: now,
            type: "weekly_plan_generated",
            summary: `Generated live Gemini weekly plan (${data.weeklyPlan.allocatedHoursTotal}h / ${data.weeklyPlan.availableHoursBudget}h budget).`
          },
          ...prev.progressEvents
        ]
      }));
    } finally {
      setGeneratingPlan(false);
    }
  };

  const handleExportIcs = () => {
    if (!twin.weeklyPlan || twin.weeklyPlan.items.length === 0) return;
    const ics = generateWeeklyPlanIcs(
      twin.weeklyPlan,
      selectedCareer?.careerName ?? twin.activeRoadmap?.careerGoal ?? "Career Exploration",
      twin.assessment.unavailableDates
    );
    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `forge-weekly-plan-${twin.profileId}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleWeeklyItem = async (itemId: string) => {
    if (!twin.weeklyPlan) return;
    await updateTwin((prev) => {
      if (!prev.weeklyPlan) return prev;
      return {
        ...prev,
        weeklyPlan: {
          ...prev.weeklyPlan,
          items: prev.weeklyPlan.items.map((item) =>
            item.id === itemId ? { ...item, completed: !item.completed } : item
          )
        }
      };
    });
  };

  if (!twin.assessmentCompleted) {
    return (
      <AppShell>
        <div className="p-6 sm:p-8 rounded-2xl border border-border bg-surface max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-elevated text-accent text-xs font-semibold">
            <Compass className="w-3.5 h-3.5" aria-hidden="true" /> Step 1: Understand Your Context
          </div>
          <h1 className="text-2xl font-bold">Welcome to your Career Command Centre</h1>
          <p className="text-sm text-muted leading-relaxed">
            Start with our calm 4-step progressive assessment—or load our primary <strong>Class 10 Explorer (Ananya)</strong> demo persona—to unlock explainable stream & career pathways, DAG-checked roadmaps, and Scenario Lab simulations.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cta text-cta-foreground text-sm font-semibold"
            >
              Start Assessment <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => loadDemoProfile("class10")}
              className="px-4 py-2.5 rounded-lg border border-border bg-elevated hover:bg-border text-accent text-sm font-semibold"
            >
              Load Class 10 Explorer Demo
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="font-medium text-accent">
                {STAGE_LABELS[twin.assessment.educationStage]}
              </span>
              <span>·</span>
              <span>
                {twin.assessment.weeklyHoursAvailable === 0
                  ? "0h/wk (Study Pause)"
                  : `${twin.assessment.weeklyHoursAvailable}h/week budget`}
              </span>
              {twin.isDemoProfile && (
                <span className="px-2 py-0.5 rounded bg-cta-subtle text-cta-text font-semibold">
                  Demo Persona
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight mt-1">
              Career Command Centre
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <Link
              href="/profile#resume"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cta text-cta-foreground text-xs font-semibold shadow-sm hover:opacity-95 transition-opacity"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              Build Resume / CV
            </Link>
            <div className="px-3.5 py-2 rounded-xl border border-border bg-surface text-xs flex items-center gap-2.5">
              <Zap className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
              <div>
                <div className="font-semibold">
                  Level {momentum.level} · {momentum.levelTitle}
                </div>
                <div className="text-muted">
                  {momentum.xp} XP · {twin.demonstratedCompetencies.length} verified skill(s)
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Context Change & Pending Proposal Alerts */}
        {pendingProposals.length > 0 && (
          <div
            role="region"
            aria-label="Pending Roadmap Proposals"
            className="p-4 rounded-xl border border-cta/50 bg-cta-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5 text-xs">
              <GitPullRequest className="w-4 h-4 text-cta-text shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <span className="font-semibold text-foreground">
                  {pendingProposals.length} Pending Roadmap Revision Proposal(s) Awaiting Your Approval
                </span>
                <p className="text-muted mt-0.5">
                  What changed? Inspect workload diffs and trade-offs before applying changes.
                </p>
              </div>
            </div>
            <Link
              href="/roadmap"
              className="px-3.5 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-semibold shrink-0 self-start sm:self-auto"
            >
              Review Proposal →
            </Link>
          </div>
        )}

        {contextAlerts.map((alertText, idx) => (
          <div
            key={idx}
            className="p-3.5 rounded-xl border border-secondary/40 bg-elevated/80 flex items-start gap-2.5 text-xs"
          >
            <BellRing className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
            <span>{alertText}</span>
          </div>
        ))}

        {/* Student-Question Cards: 1. Next Action, 2. Current Direction, 3. Accomplished */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Question 1: What should I do next? */}
          <div className="p-5 rounded-xl border-2 border-accent/30 bg-surface flex flex-col justify-between">
            <div>
              <div className="text-xs font-semibold text-accent uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" /> What Should I Do Next?
              </div>
              {nextBestAction ? (
                <>
                  <div className="mt-2 text-sm font-bold leading-snug">
                    {nextBestAction.title}
                  </div>
                  <p className="mt-1.5 text-xs text-muted">{nextBestAction.rationale}</p>
                </>
              ) : (
                <p className="mt-2 text-xs text-muted">
                  Choose a stream or career pathway in Discovery to unlock your step-by-step Next Best Action.
                </p>
              )}
            </div>
            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
              <span className="text-muted font-mono">
                {nextBestAction ? `Est. ${nextBestAction.estimatedHours}h` : "Pending choice"}
              </span>
              <Link
                href={twin.activeRoadmap ? "/roadmap" : "/discover"}
                className="font-semibold text-accent hover:underline"
              >
                {twin.activeRoadmap ? "Open Roadmap →" : "Explore Pathways →"}
              </Link>
            </div>
          </div>

          {/* Question 2: Why is this my direction? */}
          <div className="p-5 rounded-xl border border-border bg-surface flex flex-col justify-between">
            <div>
              <div className="text-xs font-semibold text-muted uppercase tracking-wider">
                Active Stream / Career Objective
              </div>
              <div className="mt-2 text-base font-bold leading-snug">
                {selectedCareer?.careerName ??
                  twin.activeRoadmap?.careerGoal ??
                  "Exploring Options (Undecided)"}
              </div>
              <p className="mt-1.5 text-xs text-muted line-clamp-2">
                {selectedCareer?.reasonsForSuitability[0] ??
                  (twin.recommendations.length > 0
                    ? `${twin.recommendations.length} tailored pathways ready to compare.`
                    : "Run Discovery to see how your subjects and curiosity align.")}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
              <Link
                href="/discover"
                className="font-semibold text-accent hover:underline inline-flex items-center gap-1"
              >
                Compare Options <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
              <Link href="/scenarios" className="text-muted hover:text-foreground">
                What-If Lab
              </Link>
            </div>
          </div>

          {/* Question 3: What have I accomplished? */}
          <div className="p-5 rounded-xl border border-border bg-surface flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-muted uppercase tracking-wider">
                <span>What Have I Accomplished?</span>
                {twin.activeRoadmap && (
                  <span className="font-mono text-accent">
                    {twin.activeRoadmap.versionLabel}
                  </span>
                )}
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-2xl font-bold">{progress.percentComplete}%</span>
                <span className="text-xs text-muted">
                  ({progress.completedTasks}/{progress.totalTasks} tasks ·{" "}
                  {progress.completedMilestones}/{progress.totalMilestones} milestones)
                </span>
              </div>
              <div
                className="mt-3 h-2.5 rounded-full bg-elevated overflow-hidden"
                role="progressbar"
                aria-label="Roadmap completion percentage"
                aria-valuenow={progress.percentComplete}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full bg-secondary transition-all duration-300"
                  style={{ width: `${progress.percentComplete}%` }}
                />
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted">
              <span>
                {progress.isPaused
                  ? "Paused (0h/wk)"
                  : progress.estimatedRemainingWeeks !== null
                  ? progress.estimatedRemainingWeeks === 0
                    ? "Completed (0 wks left)"
                    : `~${progress.estimatedRemainingWeeks} wk(s) left (est.)`
                  : "No active roadmap"}
              </span>
              <Link href="/roadmap" className="text-accent font-semibold hover:underline">
                Details →
              </Link>
            </div>
          </div>
        </div>

        {/* Weekly Execution Planner + Shortcuts */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 p-5 sm:p-6 rounded-xl border border-border bg-surface space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-accent" aria-hidden="true" />
                  Weekly Study & Exploration Plan
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Deterministically respects unlocked prerequisites, {twin.assessment.weeklyHoursAvailable}h/week capacity, and exam pauses.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {twin.weeklyPlan && twin.weeklyPlan.items.length > 0 && (
                  <button
                    type="button"
                    onClick={handleExportIcs}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-background hover:bg-elevated text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" /> Export .ICS
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleGenerateWeeklyPlan(false)}
                  disabled={generatingPlan}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-elevated hover:bg-border text-accent text-xs font-semibold shrink-0"
                >
                  {generatingPlan ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  {twin.weeklyPlan ? "Recalculate Week" : "Build Weekly Plan"}
                </button>
              </div>
            </div>

            {planNotice && (
              <div className="p-3 rounded-lg bg-elevated text-xs text-muted">{planNotice}</div>
            )}

            {twin.weeklyPlan ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-elevated/80 text-xs">
                  <span className="font-semibold">{twin.weeklyPlan.weekFocus}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono">
                      {twin.weeklyPlan.allocatedHoursTotal}h /{" "}
                      {twin.weeklyPlan.availableHoursBudget}h
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                        formatSourceBadge(twin.weeklyPlan.sourceMode).className
                      }`}
                    >
                      {formatSourceBadge(twin.weeklyPlan.sourceMode).label}
                    </span>
                  </div>
                </div>

                {twin.weeklyPlan.isPaused ? (
                  <div className="p-5 rounded-xl border border-dashed border-border text-center text-xs text-muted">
                    <strong>Study Pause Active (0h/week):</strong> No weekly tasks scheduled so you can focus completely on exams or rest.
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {twin.weeklyPlan.items.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-start justify-between gap-3 p-3 rounded-lg border border-border bg-background"
                      >
                        <label className="flex items-start gap-3 cursor-pointer flex-1">
                          <input
                            type="checkbox"
                            checked={item.completed}
                            onChange={() => toggleWeeklyItem(item.id)}
                            className="mt-1 rounded accent-[#2B4C7E]"
                          />
                          <div>
                            <div
                              className={`text-sm font-medium ${
                                item.completed ? "line-through text-muted" : ""
                              }`}
                            >
                              {item.title}
                            </div>
                            <div className="text-[11px] text-muted mt-0.5">
                              {item.category.replace("_", " ")} · Priority:{" "}
                              <strong>{item.priority}</strong>
                              {item.fitNote && ` · ${item.fitNote}`}
                            </div>
                          </div>
                        </label>
                        <span className="text-xs font-mono text-muted shrink-0">
                          {item.hours}h
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : (
              <div className="py-8 text-center border border-dashed border-border rounded-xl space-y-2.5">
                <p className="text-sm text-muted">
                  Ready to schedule unlocked tasks within your {twin.assessment.weeklyHoursAvailable}h/week budget.
                </p>
                <button
                  type="button"
                  onClick={() => handleGenerateWeeklyPlan(false)}
                  disabled={generatingPlan}
                  className="px-4 py-2 rounded-lg bg-cta text-cta-foreground text-xs font-semibold"
                >
                  Generate Weekly Plan
                </button>
              </div>
            )}
          </div>

          {/* Right Column */}
          <div className="space-y-5">
            <div className="p-5 rounded-xl border border-border bg-surface space-y-2.5">
              <h2 className="text-sm font-bold">Quick Actions</h2>
              <div className="space-y-2 text-xs">
                <Link
                  href="/scenarios"
                  className="flex items-center justify-between p-2.5 rounded-lg bg-elevated/70 hover:bg-elevated font-medium"
                >
                  <span className="flex items-center gap-2">
                    <FlaskConical className="w-4 h-4 text-accent" aria-hidden="true" />
                    Simulate What-If Scenario
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                </Link>
                <Link
                  href="/opportunities"
                  className="flex items-center justify-between p-2.5 rounded-lg bg-elevated/70 hover:bg-elevated font-medium"
                >
                  <span className="flex items-center gap-2">
                    <Radar className="w-4 h-4 text-secondary" aria-hidden="true" />
                    Inspect Verified Opportunities
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                </Link>
                <Link
                  href="/mentor"
                  className="flex items-center justify-between p-2.5 rounded-lg bg-cta-subtle hover:opacity-90 font-semibold text-cta-text"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    Ask Context-Aware AI Mentor
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/roadmap"
                  className="flex items-center justify-between p-2.5 rounded-lg bg-elevated/70 hover:bg-elevated font-medium"
                >
                  <span className="flex items-center gap-2">
                    <Map className="w-4 h-4 text-accent" aria-hidden="true" />
                    Update Hours / Pause for Exams
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface space-y-3">
              <h2 className="text-sm font-bold">Recent Progress & Decisions</h2>
              <ul className="space-y-2.5 text-xs">
                {twin.progressEvents.slice(0, 5).map((evt) => (
                  <li key={evt.id} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <div className="text-foreground leading-snug">{evt.summary}</div>
                      <div className="text-[10px] text-muted">
                        {new Date(evt.timestamp).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 rounded-xl border border-border bg-elevated/60 flex items-start gap-2 text-[11px] text-muted">
              <AlertTriangle className="w-3.5 h-3.5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Responsible Guidance: Forge supports structured exploration. Discuss stream and career commitments with parents, teachers, or mentors.
              </span>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
