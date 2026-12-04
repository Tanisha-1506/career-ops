"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  GitBranch,
  GitCommit,
  GitPullRequest,
  History,
  List,
  Loader2,
  Lock,
  PauseCircle,
  SlidersHorizontal,
  X
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useForge } from "@/components/providers/forge-provider";
import {
  applyApprovedProposal,
  calculateRoadmapProgress,
  getMissingPrerequisitesForMilestone,
  rejectProposal,
  toggleTaskCompletion
} from "@/lib/domain/career-engine";
import {
  generateDeterministicRevisionProposal,
  generateDeterministicRoadmap
} from "@/lib/domain/intelligence";
import { buildDeterministicWeeklyPlan } from "@/lib/domain/weekly-scheduler";

export default function RoadmapPage() {
  const { twin, isHydrating, aiStatus, updateTwin } = useForge();

  const [viewMode, setViewMode] = useState<"interactive" | "accessible_list">(
    "interactive"
  );
  const [expandedMilestones, setExpandedMilestones] = useState<Record<string, boolean>>({});
  const [newHours, setNewHours] = useState<number>(6);
  const [constraintsText, setConstraintsText] = useState<string>("");
  const [revisionReason, setRevisionReason] = useState<string>(
    "Upcoming board/semester exams — adjusting weekly hours"
  );
  const [showRevisionForm, setShowRevisionForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [proposing, setProposing] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const initializedRoadmapIdRef = useRef<string | null>(null);

  // Fixed bug: only sync form defaults when roadmap ID/version changes, never when toggling accordions!
  useEffect(() => {
    if (!twin) return;
    const roadmapKey = twin.activeRoadmap
      ? `${twin.activeRoadmap.id}:${twin.activeRoadmap.version}`
      : "none";

    if (initializedRoadmapIdRef.current !== roadmapKey) {
      initializedRoadmapIdRef.current = roadmapKey;
      setNewHours(
        twin.activeRoadmap?.weeklyHoursTarget ?? twin.assessment.weeklyHoursAvailable
      );
      setConstraintsText(twin.assessment.constraints.join("; "));

      if (twin.activeRoadmap) {
        const defaults: Record<string, boolean> = {};
        twin.activeRoadmap.phases.forEach((p) => {
          p.milestones.forEach((m, idx) => {
            if (idx === 0 || m.status === "in_progress") {
              defaults[m.id] = true;
            }
          });
        });
        setExpandedMilestones(defaults);
      }
    }
  }, [twin]);

  if (isHydrating || !twin) {
    return (
      <AppShell>
        <div className="py-16 flex items-center justify-center text-muted text-sm gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading Adaptive Roadmap...
        </div>
      </AppShell>
    );
  }

  const roadmap = twin.activeRoadmap;
  const progress = calculateRoadmapProgress(roadmap);
  const pendingProposals = twin.proposals.filter((p) => p.status === "pending");

  const handleToggleTask = async (taskId: string, taskTitle: string) => {
    if (!roadmap) return;
    setFeedbackMsg(null);

    const result = toggleTaskCompletion(roadmap, taskId);
    if (result.error) {
      setFeedbackMsg(result.error);
      return;
    }

    const now = new Date().toISOString();
    await updateTwin((prev) => {
      const newEvents = [...prev.progressEvents];
      if (result.taskCompleted) {
        newEvents.unshift({
          id: `evt-task-${Date.now()}`,
          timestamp: now,
          type: "task_completed",
          summary: `Completed roadmap task: "${taskTitle}".`
        });
      }

      const nextDemonstrated = [...prev.demonstratedCompetencies];
      if (result.newlyCompletedMilestone) {
        const ms = result.newlyCompletedMilestone;
        newEvents.unshift({
          id: `evt-ms-${Date.now() + 1}`,
          timestamp: now,
          type: "milestone_completed",
          summary: `Completed milestone "${ms.title}" — recorded ${ms.skillOutcomes.length} demonstrated competency(ies).`
        });
        for (const outcome of ms.skillOutcomes) {
          if (
            !nextDemonstrated.some(
              (c) => c.skill.toLowerCase() === outcome.toLowerCase()
            )
          ) {
            nextDemonstrated.push({
              skill: outcome,
              milestoneId: ms.id,
              milestoneTitle: ms.title,
              verifiedAt: now
            });
          }
        }
      }

      const nextTwin = {
        ...prev,
        demonstratedCompetencies: nextDemonstrated,
        activeRoadmap: result.updatedRoadmap,
        progressEvents: newEvents
      };

      return {
        ...nextTwin,
        weeklyPlan:
          prev.weeklyPlan?.sourceMode === "live_gemini"
            ? prev.weeklyPlan
            : buildDeterministicWeeklyPlan(nextTwin)
      };
    });
  };

  const handleRequestRevision = async (forceDeterministic = false) => {
    if (!roadmap) return;
    setFeedbackMsg(null);
    setProposing(true);
    const now = new Date().toISOString();
    const updatedConstraints = constraintsText
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (forceDeterministic || !aiStatus.verifiedLive) {
        const proposal = generateDeterministicRevisionProposal(
          roadmap,
          newHours,
          revisionReason.trim() ||
            (newHours === 0
              ? "Activated 0h/week exam pause"
              : `Weekly study hours updated to ${newHours}h/week`)
        );
        await updateTwin((prev) => ({
          ...prev,
          assessment: {
            ...prev.assessment,
            constraints: updatedConstraints
          },
          proposals: [proposal, ...prev.proposals],
          progressEvents: [
            {
              id: `evt-prop-${Date.now()}`,
              timestamp: now,
              type: "proposal_created",
              summary: `Created roadmap revision proposal (${roadmap.weeklyHoursTarget}h → ${newHours}h/wk). Awaiting student approval.`
            },
            ...prev.progressEvents
          ]
        }));
        setShowRevisionForm(false);
        return;
      }

      const res = await fetch("/api/ai/roadmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "revise",
          assessment: twin.assessment,
          currentRoadmap: roadmap,
          newWeeklyHours: newHours,
          updatedConstraints,
          revisionReason:
            revisionReason.trim() || `Weekly hours updated to ${newHours}h/week`
        })
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedbackMsg(
          `${data.error || "Live AI revision unavailable."} Generated Deterministic Revision Proposal for your review.`
        );
        const fallbackProp = generateDeterministicRevisionProposal(
          roadmap,
          newHours,
          revisionReason.trim() || `Weekly hours changed to ${newHours}h/week`
        );
        await updateTwin((prev) => ({
          ...prev,
          proposals: [fallbackProp, ...prev.proposals]
        }));
        setShowRevisionForm(false);
        return;
      }

      await updateTwin((prev) => ({
        ...prev,
        assessment: {
          ...prev.assessment,
          constraints: updatedConstraints
        },
        proposals: [data.proposal, ...prev.proposals],
        progressEvents: [
          {
            id: `evt-prop-${Date.now()}`,
            timestamp: now,
            type: "proposal_created",
            summary: `Generated live Gemini roadmap revision proposal (${data.modelUsed}). Awaiting approval.`
          },
          ...prev.progressEvents
        ]
      }));
      setShowRevisionForm(false);
    } finally {
      setProposing(false);
    }
  };

  const handleApproveProposal = async (proposalId: string) => {
    await updateTwin((prev) => {
      const next = applyApprovedProposal(prev, proposalId);
      return {
        ...next,
        weeklyPlan: buildDeterministicWeeklyPlan(next)
      };
    });
    setFeedbackMsg(
      "Revision approved! Previous roadmap archived in Version History and completed tasks preserved."
    );
  };

  const handleRejectProposal = async (proposalId: string) => {
    await updateTwin((prev) => rejectProposal(prev, proposalId));
    setFeedbackMsg("Proposal declined. Your active roadmap remains unchanged.");
  };

  const handleUpgradeToFourPhases = async () => {
    if (!roadmap) return;
    await updateTwin((prev) => {
      const current = prev.activeRoadmap;
      if (!current) return prev;
      const freshFourPhase = generateDeterministicRoadmap(
        current.careerGoal,
        prev.assessment,
        current.domain
      );
      const nextVersion = current.version + 1;
      const promoted = {
        ...freshFourPhase,
        version: nextVersion,
        versionLabel: `v${nextVersion}.0`,
        weeklyHoursTarget: current.weeklyHoursTarget
      };
      const updated = {
        ...prev,
        activeRoadmap: promoted,
        roadmapVersions: [current, ...prev.roadmapVersions],
        progressEvents: [
          {
            id: `evt-4phase-${Date.now()}`,
            timestamp: new Date().toISOString(),
            type: "proposal_approved" as const,
            summary: `Upgraded "${current.careerGoal}" to expanded 4-phase domain roadmap (${promoted.versionLabel}); archived ${current.versionLabel}.`
          },
          ...prev.progressEvents
        ]
      };
      return {
        ...updated,
        weeklyPlan: buildDeterministicWeeklyPlan(updated)
      };
    });
    setFeedbackMsg(
      "Upgraded to the expanded 4-phase domain roadmap! Your earlier roadmap was archived in History."
    );
  };

  if (!roadmap) {
    return (
      <AppShell>
        <div className="p-8 rounded-2xl border border-border bg-surface max-w-2xl space-y-4">
          <h1 className="text-xl font-bold">No Active Roadmap Yet</h1>
          <p className="text-sm text-muted leading-relaxed">
            Choose a stream or career pathway in <strong>Discover</strong> to generate a DAG-validated, time-budgeted roadmap.
          </p>
          <Link
            href="/discover"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cta text-cta-foreground text-xs font-semibold"
          >
            Go to Discover →
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded bg-elevated text-accent font-mono font-semibold">
                {roadmap.versionLabel}
              </span>
              <span className="px-2 py-0.5 rounded bg-elevated text-foreground font-medium">
                {roadmap.weeklyHoursTarget === 0
                  ? "Paused (0h/wk)"
                  : `${roadmap.weeklyHoursTarget}h / week target`}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                  roadmap.sourceMode === "live_gemini"
                    ? "bg-success-subtle text-success"
                    : "bg-elevated text-accent"
                }`}
              >
                {roadmap.sourceMode === "live_gemini"
                  ? "Live Gemini Roadmap"
                  : "Deterministic DAG Roadmap"}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight mt-1.5">
              {roadmap.careerGoal}
            </h1>
            <p className="text-xs text-muted mt-1">{roadmap.estimatedTotalWeeksNote}</p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setViewMode((v) =>
                  v === "interactive" ? "accessible_list" : "interactive"
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-semibold"
            >
              {viewMode === "interactive" ? (
                <>
                  <List className="w-3.5 h-3.5" aria-hidden="true" /> Accessible List View
                </>
              ) : (
                <>
                  <GitBranch className="w-3.5 h-3.5" aria-hidden="true" /> Interactive Accordion View
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowRevisionForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cta text-cta-foreground text-xs font-semibold"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              Update Hours / Exam Pause
            </button>

            {twin.roadmapVersions.length > 0 && (
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-semibold"
              >
                <History className="w-3.5 h-3.5" aria-hidden="true" />
                History ({twin.roadmapVersions.length})
              </button>
            )}
          </div>
        </div>

        {roadmap.phases.length < 4 && (
          <div className="p-4 rounded-xl border border-accent/30 bg-elevated flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <span className="font-semibold text-foreground">
                Expanded 4-Phase Domain Roadmap Available:
              </span>{" "}
              <span className="text-muted">
                This profile has an earlier {roadmap.phases.length}-phase roadmap. Upgrade to unlock all 4 progressive phases (Foundations → Applied Labs → Capstone → Opportunity Readiness) while archiving your current version in History.
              </span>
            </div>
            <button
              type="button"
              onClick={handleUpgradeToFourPhases}
              className="px-3.5 py-2 rounded-lg bg-accent text-accent-foreground font-semibold shrink-0 hover:opacity-95"
            >
              Upgrade to 4 Phases
            </button>
          </div>
        )}

        {feedbackMsg && (
          <div
            role="status"
            aria-live="polite"
            className="p-3.5 rounded-xl border border-border bg-elevated text-xs flex items-center justify-between gap-2"
          >
            <span className="flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
              {feedbackMsg}
            </span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => setFeedbackMsg(null)}
              className="text-muted hover:text-foreground p-1"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Metrics Summary */}
        <div className="p-5 rounded-xl border border-border bg-surface grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="text-muted">Completion</div>
            <div className="text-xl font-bold mt-0.5">{progress.percentComplete}%</div>
          </div>
          <div>
            <div className="text-muted">Milestones</div>
            <div className="text-xl font-bold mt-0.5">
              {progress.completedMilestones} / {progress.totalMilestones}
            </div>
          </div>
          <div>
            <div className="text-muted">Tasks Completed</div>
            <div className="text-xl font-bold mt-0.5">
              {progress.completedTasks} / {progress.totalTasks}
            </div>
          </div>
          <div>
            <div className="text-muted">Remaining Effort</div>
            <div className="text-xl font-bold mt-0.5">
              {progress.remainingHours}h{" "}
              <span className="text-xs font-normal text-muted">
                {progress.isPaused
                  ? "(Paused)"
                  : progress.estimatedRemainingWeeks !== null
                  ? `(~${progress.estimatedRemainingWeeks} wks)`
                  : ""}
              </span>
            </div>
          </div>
        </div>

        {/* Revision Trigger Form (Supports 0h/week Pause!) */}
        {showRevisionForm && (
          <div className="p-5 rounded-xl border-2 border-accent/40 bg-surface space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">
                Update Study Hours / Pause for Exams & Propose Revision
              </h2>
              <button
                type="button"
                onClick={() => setShowRevisionForm(false)}
                className="text-xs font-semibold text-muted hover:text-foreground"
              >
                Cancel
              </button>
            </div>
            <p className="text-xs text-muted">
              Set to <strong>0 hrs/week</strong> for a temporary exam pause, or adjust hours/constraints. Generates an inspectable proposal—never mutates your active plan without approval.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-semibold mb-1" htmlFor="rev-hours">
                  New Weekly Availability:{" "}
                  <strong className="text-accent">
                    {newHours} hrs/week {newHours === 0 ? "(Exam Pause)" : ""}
                  </strong>{" "}
                  (currently {roadmap.weeklyHoursTarget}h/wk)
                </label>
                <input
                  id="rev-hours"
                  type="range"
                  min={0}
                  max={40}
                  value={newHours}
                  onChange={(e) => setNewHours(Number(e.target.value))}
                  className="w-full accent-[#2B4C7E]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1" htmlFor="rev-constraints">
                  Updated Constraints
                </label>
                <input
                  id="rev-constraints"
                  type="text"
                  value={constraintsText}
                  onChange={(e) => setConstraintsText(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block font-semibold mb-1" htmlFor="rev-reason">
                  Reason for Revision
                </label>
                <input
                  id="rev-reason"
                  type="text"
                  value={revisionReason}
                  onChange={(e) => setRevisionReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2 justify-end">
              {aiStatus.verifiedLive && (
                <button
                  type="button"
                  onClick={() => handleRequestRevision(true)}
                  disabled={proposing}
                  className="px-3.5 py-2 rounded-lg border border-border bg-elevated text-xs font-semibold"
                >
                  Generate Deterministic Proposal
                </button>
              )}
              <button
                type="button"
                onClick={() => handleRequestRevision(!aiStatus.verifiedLive)}
                disabled={proposing}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-cta text-cta-foreground text-xs font-semibold"
              >
                {proposing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Drafting Proposal...
                  </>
                ) : (
                  "Propose Roadmap Revision"
                )}
              </button>
            </div>
          </div>
        )}

        {/* Pending Proposals Before/After Preview */}
        {pendingProposals.map((prop) => (
          <div
            key={prop.id}
            className="p-5 sm:p-6 rounded-xl border-2 border-cta bg-surface space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-cta-text">
                  <GitPullRequest className="w-4 h-4" aria-hidden="true" />
                  Before-and-After Revision Proposal — Approval Required
                </div>
                <h2 className="text-base font-bold mt-1">{prop.triggerReason}</h2>
              </div>
              <span className="px-2.5 py-0.5 rounded bg-elevated text-accent text-[11px] font-semibold">
                {prop.sourceMode === "live_gemini" ? "Live Gemini Reviewer" : "Deterministic Reviewer"}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-elevated/70 space-y-1">
                <div className="font-semibold">What Will Change</div>
                <p className="text-muted">{prop.whatWillChange}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-elevated/70 space-y-1">
                <div className="font-semibold">Why It Should Change</div>
                <p className="text-muted">{prop.whyItShouldChange}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <div className="font-semibold mb-1">Before vs. After Workload</div>
                <p className="text-muted">
                  Weekly: <strong>{prop.workloadImpact.previousWeeklyHours}h</strong> →{" "}
                  <strong>{prop.workloadImpact.proposedWeeklyHours}h/wk</strong>
                </p>
                <p className="text-muted">
                  Total Effort: {prop.workloadImpact.previousTotalHours}h →{" "}
                  {prop.workloadImpact.proposedTotalHours}h
                </p>
                <p className="text-muted mt-1">{prop.workloadImpact.summary}</p>
              </div>

              <div>
                <div className="font-semibold mb-1">Preserved & Modified Scope</div>
                <p className="text-muted">
                  <strong>Preserved ({prop.retainedMilestoneTitles.length}):</strong>{" "}
                  {prop.retainedMilestoneTitles.slice(0, 4).join(", ")}
                </p>
                {prop.addedTasksSummary.length > 0 && (
                  <p className="text-success mt-1">
                    <strong>+ Added:</strong> {prop.addedTasksSummary.join("; ")}
                  </p>
                )}
                {prop.removedOrDeferredTasksSummary.length > 0 && (
                  <p className="text-warning mt-1">
                    <strong>~ Rescoped/Paused:</strong>{" "}
                    {prop.removedOrDeferredTasksSummary.join("; ")}
                  </p>
                )}
              </div>

              <div>
                <div className="font-semibold mb-1">Trade-Offs & Risks</div>
                <ul className="list-disc list-inside text-muted space-y-1">
                  {prop.importantTradeOffs.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-3 border-t border-border flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={() => handleRejectProposal(prop.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border bg-background hover:bg-elevated text-xs font-semibold"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" /> Decline Revision
              </button>
              <button
                type="button"
                onClick={() => handleApproveProposal(prop.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-semibold hover:opacity-95"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" /> Approve & Apply (Archives {roadmap.versionLabel})
              </button>
            </div>
          </div>
        ))}

        {/* Version History */}
        {showHistory && twin.roadmapVersions.length > 0 && (
          <div className="p-5 rounded-xl border border-border bg-surface space-y-3">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <History className="w-4 h-4 text-accent" aria-hidden="true" />
              Archived Roadmap Versions ({twin.roadmapVersions.length})
            </h2>
            <div className="space-y-2 text-xs">
              {twin.roadmapVersions.map((ver) => {
                const verMetrics = calculateRoadmapProgress(ver);
                return (
                  <div
                    key={`${ver.id}-${ver.version}`}
                    className="p-3 rounded-lg bg-elevated/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <GitCommit className="w-3.5 h-3.5 text-accent" aria-hidden="true" />
                      <span className="font-mono font-semibold">{ver.versionLabel}</span>
                      <span className="font-medium">{ver.careerGoal}</span>
                      <span className="text-muted">({ver.weeklyHoursTarget}h/wk)</span>
                    </div>
                    <div className="text-muted">
                      {verMetrics.completedTasks}/{verMetrics.totalTasks} tasks done ·{" "}
                      {new Date(ver.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {progress.isPaused && (
          <div className="p-4 rounded-xl border border-secondary/40 bg-elevated flex items-center gap-2.5 text-xs">
            <PauseCircle className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
            <span>
              <strong>0-Hour Study Pause Active:</strong> Tasks remain inspectable and checkable whenever you choose, with zero weekly pressure during exams.
            </span>
          </div>
        )}

        {/* Roadmap Phases & Milestones */}
        <div className="space-y-5">
          {roadmap.phases.map((phase) => (
            <section
              key={phase.id}
              aria-label={phase.title}
              className="p-5 sm:p-6 rounded-xl border border-border bg-surface space-y-4"
            >
              <div>
                <h2 className="text-lg font-bold">{phase.title}</h2>
                <p className="text-xs text-muted mt-0.5">{phase.summary}</p>
              </div>

              <div className="space-y-3">
                {phase.milestones.map((ms) => {
                  const isOpen =
                    viewMode === "accessible_list" || Boolean(expandedMilestones[ms.id]);
                  const isLocked = ms.status === "locked";
                  const isDone = ms.status === "completed";
                  const missingPrereqs = isLocked
                    ? getMissingPrerequisitesForMilestone(roadmap, ms.id)
                    : [];

                  return (
                    <div
                      key={ms.id}
                      className={`rounded-xl border transition-colors ${
                        isDone
                          ? "border-success/40 bg-success-subtle/30"
                          : isLocked
                          ? "border-border bg-elevated/40"
                          : "border-secondary/40 bg-background"
                      }`}
                    >
                      {viewMode === "interactive" ? (
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          onClick={() =>
                            setExpandedMilestones((prev) => ({
                              ...prev,
                              [ms.id]: !prev[ms.id]
                            }))
                          }
                          className="w-full p-4 flex items-center justify-between gap-3 text-left"
                        >
                          <div className="flex items-center gap-3">
                            {isDone ? (
                              <CheckCircle2 className="w-5 h-5 text-success shrink-0" aria-hidden="true" />
                            ) : isLocked ? (
                              <Lock className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
                            ) : isOpen ? (
                              <ChevronDown className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                            ) : (
                              <ChevronRight className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
                            )}
                            <div>
                              <div className="text-sm font-bold">{ms.title}</div>
                              <div className="text-[11px] text-muted mt-0.5 flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3" aria-hidden="true" /> {ms.estimatedHours}h
                                </span>
                                <span>·</span>
                                <span>
                                  {ms.tasks.filter((t) => t.completed).length}/{ms.tasks.length} tasks
                                </span>
                              </div>
                            </div>
                          </div>

                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize shrink-0 ${
                              isDone
                                ? "bg-success-subtle text-success"
                                : ms.status === "in_progress"
                                ? "bg-cta-subtle text-cta-text"
                                : isLocked
                                ? "bg-elevated text-muted"
                                : "bg-elevated text-accent"
                            }`}
                          >
                            {ms.status === "locked"
                              ? "Locked (Prereq Needed)"
                              : ms.status.replace("_", " ")}
                          </span>
                        </button>
                      ) : (
                        <div className="p-4 flex items-center justify-between gap-3">
                          <h3 className="text-sm font-bold">{ms.title}</h3>
                          <span className="text-xs font-semibold capitalize">
                            Status: {ms.status.replace("_", " ")} ({ms.estimatedHours}h)
                          </span>
                        </div>
                      )}

                      {isOpen && (
                        <div className="px-4 pb-4 pt-2 border-t border-border space-y-4 text-xs">
                          {isLocked && missingPrereqs.length > 0 && (
                            <div className="p-3 rounded-lg bg-warning-subtle text-foreground flex items-start gap-2">
                              <Lock className="w-3.5 h-3.5 text-warning shrink-0 mt-0.5" aria-hidden="true" />
                              <span>
                                <strong>Why is this locked?</strong> Complete prerequisite milestone(s) first:{" "}
                                <strong>{missingPrereqs.map((m) => m.title).join(", ")}</strong>.
                              </span>
                            </div>
                          )}

                          <p className="text-muted leading-relaxed">{ms.description}</p>

                          <div className="space-y-2">
                            <div className="font-semibold text-foreground">
                              Actionable Tasks
                            </div>
                            {ms.tasks.map((task) => (
                              <label
                                key={task.id}
                                className={`flex items-start justify-between gap-3 p-3 rounded-lg border border-border bg-surface ${
                                  isLocked ? "opacity-75 cursor-not-allowed" : "cursor-pointer"
                                }`}
                              >
                                <span className="flex items-start gap-2.5">
                                  <input
                                    type="checkbox"
                                    disabled={isLocked}
                                    checked={task.completed}
                                    onChange={() => handleToggleTask(task.id, task.title)}
                                    className="mt-0.5 accent-[#2B4C7E]"
                                  />
                                  <span
                                    className={
                                      task.completed ? "line-through text-muted" : "text-foreground"
                                    }
                                  >
                                    {task.title}
                                  </span>
                                </span>
                                <span className="font-mono text-muted shrink-0">
                                  {task.estimatedHours}h
                                </span>
                              </label>
                            ))}
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                            <div className="p-3 rounded-lg bg-elevated/60 border border-border space-y-1.5">
                              <div>
                                <span className="font-semibold">Demonstrated Skill Outcomes: </span>
                                <span className="text-muted">{ms.skillOutcomes.join(", ")}</span>
                              </div>
                              <div>
                                <span className="font-semibold">Completion Criteria: </span>
                                <span className="text-muted">{ms.completionCriteria}</span>
                              </div>
                            </div>

                            {ms.suggestedResources.length > 0 && (
                              <div className="p-3 rounded-lg bg-elevated/60 border border-border space-y-1">
                                <div className="font-semibold">Verified Resources</div>
                                <ul className="space-y-1 text-muted">
                                  {ms.suggestedResources.map((res, idx) => (
                                    <li key={idx} className="flex items-center justify-between gap-2">
                                      <span>
                                        {res.url ? (
                                          <a
                                            href={res.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-accent font-medium hover:underline inline-flex items-center gap-1"
                                          >
                                            {res.title}
                                            <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                          </a>
                                        ) : (
                                          res.title
                                        )}
                                      </span>
                                      <span className="px-1.5 py-0.5 rounded bg-surface text-[10px] uppercase font-semibold">
                                        {res.cost}
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
