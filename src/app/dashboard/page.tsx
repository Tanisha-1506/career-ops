"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Compass,
  GitPullRequest,
  Loader2,
  Map,
  Radar,
  RefreshCw,
  Sparkles,
  Zap
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useCareerOps } from "@/components/providers/career-ops-provider";
import {
  calculateRoadmapProgress,
  computeMomentumStats,
  getDeterministicNextBestAction,
  STAGE_LABELS
} from "@/lib/domain/career-engine";
import { buildOfflineDemoWeeklyPlan } from "@/lib/domain/demo-profiles";

export default function DashboardPage() {
  const { twin, isHydrating, aiStatus, updateTwin, loadDemoProfile } = useCareerOps();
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

  const selectedCareer = twin.recommendations.find((r) => r.id === twin.selectedCareerId);
  const progress = calculateRoadmapProgress(twin.activeRoadmap);
  const momentum = computeMomentumStats(twin);
  const nextBestAction =
    twin.weeklyPlan?.nextBestAction ?? getDeterministicNextBestAction(twin.activeRoadmap);
  const pendingProposals = twin.proposals.filter((p) => p.status === "pending");

  const handleGenerateWeeklyPlan = async (forceOffline = false) => {
    setGeneratingPlan(true);
    setPlanNotice(null);
    const now = new Date().toISOString();
    try {
      if (forceOffline || !aiStatus.verifiedLive) {
        const demoPlan = buildOfflineDemoWeeklyPlan(twin);
        await updateTwin((prev) => ({
          ...prev,
          weeklyPlan: demoPlan,
          progressEvents: [
            {
              id: `evt-${Date.now()}`,
              timestamp: now,
              type: "weekly_plan_generated",
              summary: `Generated weekly action plan (${demoPlan.allocatedHoursTotal}h / ${demoPlan.availableHoursBudget}h budget — Offline Demo Mode).`
            },
            ...prev.progressEvents
          ]
        }));
        if (!forceOffline) {
          setPlanNotice(
            "Generated weekly plan via labelled Offline Demo Planner (GEMINI_API_KEY not configured)."
          );
        }
        return;
      }

      const res = await fetch("/api/ai/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "weekly_plan", twin })
      });
      const data = await res.json();
      if (!res.ok) {
        setPlanNotice(data.error || "Live AI planner unavailable; using deterministic planner.");
        const fallback = buildOfflineDemoWeeklyPlan(twin);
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
        <div className="p-8 rounded-2xl border border-border bg-surface max-w-2xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent-subtle text-accent text-xs font-medium">
            <Compass className="w-3.5 h-3.5" /> Step 1 Required
          </div>
          <h1 className="text-2xl font-bold">Welcome to your Career Command Centre</h1>
          <p className="text-sm text-muted leading-relaxed">
            Your Career Digital Twin is empty. Complete the 3-minute structured assessment—or load the labelled Second-Year Engineering Student demo profile—to unlock personalised pathways, adaptive roadmaps, and opportunity readiness.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-accent-foreground text-sm font-medium"
            >
              Start Assessment <ArrowRight className="w-4 h-4" />
            </Link>
            <button
              type="button"
              onClick={() => loadDemoProfile()}
              className="px-4 py-2.5 rounded-lg border border-border bg-elevated hover:bg-border text-sm font-medium"
            >
              Load Labelled Demo Student
            </button>
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Command Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted">
              <span>{STAGE_LABELS[twin.assessment.educationStage]}</span>
              <span>·</span>
              <span>{twin.assessment.weeklyHoursAvailable}h/week budget</span>
              {twin.isDemoProfile && (
                <span className="px-2 py-0.5 rounded bg-accent-subtle text-accent font-medium">
                  Labelled Demo Student
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold tracking-tight mt-1">
              Career Command Centre
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3.5 py-2 rounded-xl border border-border bg-surface text-xs flex items-center gap-2">
              <Zap className="w-4 h-4 text-accent" />
              <div>
                <div className="font-semibold">
                  Level {momentum.level} · {momentum.levelTitle}
                </div>
                <div className="text-muted">{momentum.xp} XP earned from real actions</div>
              </div>
            </div>
          </div>
        </div>

        {/* Pending Proposal Banner */}
        {pendingProposals.length > 0 && (
          <div className="p-4 rounded-xl border border-warning/50 bg-warning-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs">
              <GitPullRequest className="w-4 h-4 text-warning shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-foreground">
                  {pendingProposals.length} Pending Roadmap Revision Proposal(s) Awaiting Approval
                </span>
                <p className="text-muted mt-0.5">
                  Career Ops never overwrites your active roadmap silently. Review the proposed workload diff and trade-offs.
                </p>
              </div>
            </div>
            <Link
              href="/roadmap"
              className="px-3.5 py-2 rounded-lg bg-surface border border-border text-xs font-semibold shrink-0 hover:bg-elevated"
            >
              Review Proposal →
            </Link>
          </div>
        )}

        {/* Top Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Card 1: Career Direction */}
          <div className="p-5 rounded-xl border border-border bg-surface flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-muted uppercase tracking-wider">
                Active Career Direction
              </div>
              <div className="mt-2 text-lg font-bold">
                {selectedCareer?.careerName ??
                  twin.activeRoadmap?.careerGoal ??
                  "Exploring Career Pathways"}
              </div>
              <p className="mt-1 text-xs text-muted line-clamp-2">
                {selectedCareer?.conciseDescription ??
                  (twin.recommendations.length > 0
                    ? `${twin.recommendations.length} personalised pathways ready for comparison.`
                    : "Generate recommendations in Career Discovery to choose a direction.")}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border">
              <Link
                href="/discover"
                className="text-xs font-medium text-accent hover:underline inline-flex items-center gap-1"
              >
                {selectedCareer ? "Compare or switch pathways" : "Explore Career Discovery"}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Card 2: Next Best Action */}
          <div className="p-5 rounded-xl border border-accent/40 bg-surface flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-accent uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" /> Next Best Action
              </div>
              {nextBestAction ? (
                <>
                  <div className="mt-2 text-sm font-semibold leading-snug">
                    {nextBestAction.title}
                  </div>
                  <p className="mt-1 text-xs text-muted">{nextBestAction.rationale}</p>
                </>
              ) : (
                <p className="mt-2 text-xs text-muted">
                  Select a career pathway and generate your roadmap to unlock your deterministic Next Best Action.
                </p>
              )}
            </div>
            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs">
              <span className="text-muted">
                {nextBestAction ? `Est. ${nextBestAction.estimatedHours}h` : "Action pending"}
              </span>
              <Link
                href={twin.activeRoadmap ? "/roadmap" : "/discover"}
                className="font-medium text-accent hover:underline"
              >
                {twin.activeRoadmap ? "Open Roadmap →" : "Choose Pathway →"}
              </Link>
            </div>
          </div>

          {/* Card 3: Milestone Progress */}
          <div className="p-5 rounded-xl border border-border bg-surface flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-muted uppercase tracking-wider">
                <span>Roadmap Progress</span>
                {twin.activeRoadmap && (
                  <span className="font-mono text-foreground">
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
                className="mt-3 h-2 rounded-full bg-elevated overflow-hidden"
                role="progressbar"
                aria-valuenow={progress.percentComplete}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full bg-success transition-all duration-300"
                  style={{ width: `${progress.percentComplete}%` }}
                />
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted">
              <span>
                {progress.estimatedRemainingWeeks
                  ? `~${progress.estimatedRemainingWeeks} wks remaining (est.)`
                  : "No active roadmap"}
              </span>
              <Link href="/roadmap" className="text-accent font-medium hover:underline">
                Manage →
              </Link>
            </div>
          </div>
        </div>

        {/* Weekly Plan & Agent Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 p-6 rounded-xl border border-border bg-surface space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold flex items-center gap-2">
                  <CalendarClock className="w-4 h-4 text-accent" />
                  Weekly Action Plan
                </h2>
                <p className="text-xs text-muted mt-0.5">
                  Capped deterministically to your {twin.assessment.weeklyHoursAvailable}h/week availability.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleGenerateWeeklyPlan(false)}
                disabled={generatingPlan}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-elevated hover:bg-border text-xs font-medium shrink-0"
              >
                {generatingPlan ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                {twin.weeklyPlan ? "Refresh Weekly Plan" : "Generate Weekly Plan"}
              </button>
            </div>

            {planNotice && (
              <div className="p-3 rounded-lg bg-elevated text-xs text-muted">{planNotice}</div>
            )}

            {twin.weeklyPlan ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-elevated/60 text-xs">
                  <span className="font-medium">{twin.weeklyPlan.weekFocus}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono">
                      {twin.weeklyPlan.allocatedHoursTotal}h /{" "}
                      {twin.weeklyPlan.availableHoursBudget}h allocated
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                        twin.weeklyPlan.sourceMode === "live_gemini"
                          ? "bg-success-subtle text-success"
                          : "bg-warning-subtle text-warning"
                      }`}
                    >
                      {twin.weeklyPlan.sourceMode === "live_gemini"
                        ? "Live Gemini"
                        : "Offline Demo"}
                    </span>
                  </div>
                </div>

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
                          className="mt-1 rounded accent-[#8B5CF6]"
                        />
                        <div>
                          <div
                            className={`text-sm font-medium ${
                              item.completed ? "line-through text-muted" : ""
                            }`}
                          >
                            {item.title}
                          </div>
                          <div className="text-[11px] text-muted mt-0.5 capitalize">
                            {item.category.replace("_", " ")} · Priority: {item.priority}
                          </div>
                        </div>
                      </label>
                      <span className="text-xs font-mono text-muted shrink-0">
                        {item.hours}h
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="py-8 text-center border border-dashed border-border rounded-xl space-y-2">
                <p className="text-sm text-muted">
                  No weekly sprint generated yet for your current profile state.
                </p>
                <button
                  type="button"
                  onClick={() => handleGenerateWeeklyPlan(false)}
                  disabled={generatingPlan}
                  className="px-4 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-medium"
                >
                  Generate {twin.assessment.weeklyHoursAvailable}h Weekly Plan
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Agent Insights & Recent Progress */}
          <div className="space-y-6">
            <div className="p-5 rounded-xl border border-border bg-surface space-y-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                Agent Intelligence Shortcuts
              </h2>
              <div className="space-y-2 text-xs">
                <Link
                  href="/opportunities"
                  className="flex items-center justify-between p-2.5 rounded-lg bg-elevated/60 hover:bg-elevated"
                >
                  <span className="flex items-center gap-2">
                    <Radar className="w-4 h-4 text-accent" />
                    Check Opportunity Radar
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-muted" />
                </Link>
                <Link
                  href="/mentor"
                  className="flex items-center justify-between p-2.5 rounded-lg bg-elevated/60 hover:bg-elevated"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-success" />
                    Ask Context-Aware AI Mentor
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-muted" />
                </Link>
                <Link
                  href="/roadmap"
                  className="flex items-center justify-between p-2.5 rounded-lg bg-elevated/60 hover:bg-elevated"
                >
                  <span className="flex items-center gap-2">
                    <Map className="w-4 h-4 text-accent" />
                    Update Study Hours / Revise Plan
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-muted" />
                </Link>
              </div>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface space-y-3">
              <h2 className="text-sm font-semibold">Recent Digital Twin Activity</h2>
              <ul className="space-y-2.5 text-xs">
                {twin.progressEvents.slice(0, 5).map((evt) => (
                  <li key={evt.id} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-success shrink-0 mt-0.5" />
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

            <div className="p-3.5 rounded-xl border border-border bg-surface/60 flex items-start gap-2 text-[11px] text-muted">
              <AlertTriangle className="w-3.5 h-3.5 text-warning shrink-0 mt-0.5" />
              <span>
                Guidance note: AI insights support structured exploration. Discuss major academic or career commitments with mentors, teachers, or family.
              </span>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
