"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  GitCommit,
  GitPullRequest,
  History,
  Loader2,
  Lock,
  SlidersHorizontal,
  X
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useCareerOps } from "@/components/providers/career-ops-provider";
import {
  applyApprovedProposal,
  calculateRoadmapProgress,
  rejectProposal,
  toggleTaskCompletion
} from "@/lib/domain/career-engine";
import {
  buildOfflineDemoRevisionProposal,
  buildOfflineDemoWeeklyPlan
} from "@/lib/domain/demo-profiles";

export default function RoadmapPage() {
  const { twin, isHydrating, aiStatus, updateTwin } = useCareerOps();

  const [expandedMilestones, setExpandedMilestones] = useState<Record<string, boolean>>({});
  const [newHours, setNewHours] = useState<number>(10);
  const [constraintsText, setConstraintsText] = useState<string>("");
  const [revisionReason, setRevisionReason] = useState<string>(
    "Upcoming semester exams reduced my weekly study availability"
  );
  const [showRevisionForm, setShowRevisionForm] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [proposing, setProposing] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!twin) return;
    setNewHours(twin.activeRoadmap?.weeklyHoursTarget ?? twin.assessment.weeklyHoursAvailable);
    setConstraintsText(twin.assessment.constraints.join("; "));

    // Auto-expand first milestone of each phase on initial view
    if (twin.activeRoadmap && Object.keys(expandedMilestones).length === 0) {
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
  }, [twin, expandedMilestones]);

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
      let updatedSkills = [...prev.assessment.existingSkills];
      if (result.newlyCompletedMilestone) {
        newEvents.unshift({
          id: `evt-ms-${Date.now() + 1}`,
          timestamp: now,
          type: "milestone_completed",
          summary: `Unlocked milestone completion: "${result.newlyCompletedMilestone.title}"!`
        });
        // Add or upgrade skill outcomes in the Digital Twin
        for (const outcome of result.newlyCompletedMilestone.skillOutcomes) {
          const idx = updatedSkills.findIndex(
            (s) => s.name.toLowerCase() === outcome.toLowerCase()
          );
          if (idx === -1) {
            updatedSkills.push({
              name: outcome,
              confidence: "intermediate",
              verifiedByMilestone: true
            });
          } else {
            updatedSkills[idx] = {
              ...updatedSkills[idx],
              confidence:
                updatedSkills[idx].confidence === "beginner"
                  ? "intermediate"
                  : "advanced",
              verifiedByMilestone: true
            };
          }
        }
      }

      const nextTwin = {
        ...prev,
        assessment: {
          ...prev.assessment,
          existingSkills: updatedSkills
        },
        activeRoadmap: result.updatedRoadmap,
        progressEvents: newEvents
      };

      return {
        ...nextTwin,
        weeklyPlan: buildOfflineDemoWeeklyPlan(nextTwin)
      };
    });
  };

  const handleRequestRevision = async (forceOffline = false) => {
    if (!roadmap) return;
    setFeedbackMsg(null);
    setProposing(true);
    const now = new Date().toISOString();
    const updatedConstraints = constraintsText
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (forceOffline || !aiStatus.verifiedLive) {
        const proposal = buildOfflineDemoRevisionProposal(
          roadmap,
          newHours,
          revisionReason.trim() || `Weekly study hours changed to ${newHours}h/week`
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
              summary: `Generated proposed roadmap revision (${roadmap.weeklyHoursTarget}h -> ${newHours}h/wk — Offline Demo Reviewer). Awaiting student approval.`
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
          `${data.error || "Live AI revision failed."} Generating Offline Demo Revision Proposal instead so you can inspect the workflow.`
        );
        const fallbackProp = buildOfflineDemoRevisionProposal(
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
            summary: `Generated live Gemini roadmap revision proposal (${data.modelUsed}). Awaiting explicit approval.`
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
        weeklyPlan: buildOfflineDemoWeeklyPlan(next)
      };
    });
    setFeedbackMsg(
      "Revision approved! Previous roadmap preserved in Version History and completed tasks carried forward."
    );
  };

  const handleRejectProposal = async (proposalId: string) => {
    await updateTwin((prev) => rejectProposal(prev, proposalId));
    setFeedbackMsg("Proposal declined. Your active roadmap remains unchanged.");
  };

  if (!roadmap) {
    return (
      <AppShell>
        <div className="p-8 rounded-2xl border border-border bg-surface max-w-2xl space-y-4">
          <h1 className="text-xl font-bold">No Active Roadmap Yet</h1>
          <p className="text-sm text-muted leading-relaxed">
            Choose one of your personalised career pathways in <strong>Career Discovery</strong> to generate a prerequisite-checked, time-budgeted roadmap.
          </p>
          <Link
            href="/discover"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-accent-foreground text-xs font-medium"
          >
            Go to Career Discovery →
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded bg-accent-subtle text-accent font-mono font-semibold">
                {roadmap.versionLabel}
              </span>
              <span className="px-2 py-0.5 rounded bg-elevated text-muted">
                {roadmap.weeklyHoursTarget}h / week target
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                  roadmap.sourceMode === "live_gemini"
                    ? "bg-success-subtle text-success"
                    : "bg-warning-subtle text-warning"
                }`}
              >
                {roadmap.sourceMode === "live_gemini"
                  ? "Live Gemini Roadmap"
                  : "Labelled Offline Demo Roadmap"}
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
              onClick={() => setShowRevisionForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-medium"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Update Hours / Propose Revision
            </button>
            {twin.roadmapVersions.length > 0 && (
              <button
                type="button"
                onClick={() => setShowHistory((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-medium"
              >
                <History className="w-3.5 h-3.5" />
                History ({twin.roadmapVersions.length})
              </button>
            )}
          </div>
        </div>

        {feedbackMsg && (
          <div className="p-3.5 rounded-xl border border-border bg-elevated text-xs flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-accent shrink-0" />
              {feedbackMsg}
            </span>
            <button
              type="button"
              onClick={() => setFeedbackMsg(null)}
              className="text-muted hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Progress Bar Summary */}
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
                (~{progress.estimatedRemainingWeeks ?? 1} wks)
              </span>
            </div>
          </div>
        </div>

        {/* Constraint Change & Revision Proposal Trigger Panel */}
        {showRevisionForm && (
          <div className="p-5 rounded-xl border border-accent/50 bg-surface space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                Update Circumstances & Request Proposed Roadmap Revision
              </h2>
              <button
                type="button"
                onClick={() => setShowRevisionForm(false)}
                className="text-xs text-muted hover:text-foreground"
              >
                Cancel
              </button>
            </div>
            <p className="text-xs text-muted">
              Career Ops will generate a <strong>Proposed Revision</strong> showing exact workload diffs and trade-offs. Your active roadmap will NOT change until you approve.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-medium mb-1" htmlFor="rev-hours">
                  Updated Weekly Study Availability: <strong>{newHours} hrs/week</strong> (currently {roadmap.weeklyHoursTarget}h/wk)
                </label>
                <input
                  id="rev-hours"
                  type="range"
                  min={2}
                  max={40}
                  value={newHours}
                  onChange={(e) => setNewHours(Number(e.target.value))}
                  className="w-full accent-[#8B5CF6]"
                />
              </div>
              <div>
                <label className="block font-medium mb-1" htmlFor="rev-constraints">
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
                <label className="block font-medium mb-1" htmlFor="rev-reason">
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
              {!aiStatus.verifiedLive && (
                <button
                  type="button"
                  onClick={() => handleRequestRevision(true)}
                  disabled={proposing}
                  className="px-3.5 py-2 rounded-lg border border-border bg-elevated text-xs font-medium"
                >
                  Generate Offline Demo Revision Proposal
                </button>
              )}
              <button
                type="button"
                onClick={() => handleRequestRevision(false)}
                disabled={proposing}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-medium"
              >
                {proposing ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating Proposal...
                  </>
                ) : (
                  "Generate Proposed Revision"
                )}
              </button>
            </div>
          </div>
        )}

        {/* Pending Proposals Review & Approval Section */}
        {pendingProposals.map((prop) => (
          <div
            key={prop.id}
            className="p-6 rounded-xl border-2 border-warning/60 bg-surface space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-warning">
                  <GitPullRequest className="w-4 h-4" />
                  Pending Roadmap Revision Proposal — Approval Required
                </div>
                <h2 className="text-base font-bold mt-1">{prop.triggerReason}</h2>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded text-[11px] font-medium ${
                  prop.sourceMode === "live_gemini"
                    ? "bg-success-subtle text-success"
                    : "bg-warning-subtle text-warning"
                }`}
              >
                {prop.sourceMode === "live_gemini"
                  ? "Live Gemini Plan Reviewer"
                  : "Offline Demo Plan Reviewer"}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-lg bg-elevated/60 space-y-1.5">
                <div className="font-semibold">What Will Change</div>
                <p className="text-muted">{prop.whatWillChange}</p>
              </div>
              <div className="p-3.5 rounded-lg bg-elevated/60 space-y-1.5">
                <div className="font-semibold">Why It Should Change</div>
                <p className="text-muted">{prop.whyItShouldChange}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div>
                <div className="font-semibold mb-1">Workload Impact</div>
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
                <div className="font-semibold mb-1">Retained & Added Scope</div>
                <p className="text-muted">
                  <strong>Retained Milestones ({prop.retainedMilestoneTitles.length}):</strong>{" "}
                  {prop.retainedMilestoneTitles.slice(0, 4).join(", ")}
                </p>
                {prop.addedTasksSummary.length > 0 && (
                  <p className="text-success mt-1">
                    <strong>+ Added:</strong> {prop.addedTasksSummary.join("; ")}
                  </p>
                )}
                {prop.removedOrDeferredTasksSummary.length > 0 && (
                  <p className="text-warning mt-1">
                    <strong>~ Rescoped/Deferred:</strong>{" "}
                    {prop.removedOrDeferredTasksSummary.join("; ")}
                  </p>
                )}
              </div>

              <div>
                <div className="font-semibold mb-1">Important Trade-Offs</div>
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
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border bg-background hover:bg-elevated text-xs font-medium"
              >
                <X className="w-3.5 h-3.5" /> Decline Revision
              </button>
              <button
                type="button"
                onClick={() => handleApproveProposal(prop.id)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-success text-white text-xs font-medium hover:opacity-95"
              >
                <Check className="w-3.5 h-3.5" /> Approve & Apply Revision (Saves {roadmap.versionLabel} to History)
              </button>
            </div>
          </div>
        ))}

        {/* Archived Version History Viewer */}
        {showHistory && twin.roadmapVersions.length > 0 && (
          <div className="p-5 rounded-xl border border-border bg-surface space-y-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <History className="w-4 h-4 text-accent" />
              Previous Roadmap Versions ({twin.roadmapVersions.length})
            </h2>
            <div className="space-y-2 text-xs">
              {twin.roadmapVersions.map((ver) => {
                const verMetrics = calculateRoadmapProgress(ver);
                return (
                  <div
                    key={`${ver.id}-${ver.version}`}
                    className="p-3 rounded-lg bg-elevated/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2">
                      <GitCommit className="w-3.5 h-3.5 text-accent" />
                      <span className="font-mono font-semibold">{ver.versionLabel}</span>
                      <span>{ver.careerGoal}</span>
                      <span className="text-muted">({ver.weeklyHoursTarget}h/wk)</span>
                    </div>
                    <div className="text-muted">
                      {verMetrics.completedTasks}/{verMetrics.totalTasks} tasks done · Archived{" "}
                      {new Date(ver.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Roadmap Phases & Milestones */}
        <div className="space-y-5">
          {roadmap.phases.map((phase) => (
            <section
              key={phase.id}
              className="p-5 sm:p-6 rounded-xl border border-border bg-surface space-y-4"
            >
              <div>
                <h2 className="text-lg font-bold">{phase.title}</h2>
                <p className="text-xs text-muted mt-0.5">{phase.summary}</p>
              </div>

              <div className="space-y-3">
                {phase.milestones.map((ms) => {
                  const isOpen = Boolean(expandedMilestones[ms.id]);
                  const isLocked = ms.status === "locked";
                  const isDone = ms.status === "completed";

                  return (
                    <div
                      key={ms.id}
                      className={`rounded-xl border transition-colors ${
                        isDone
                          ? "border-success/40 bg-success-subtle/20"
                          : isLocked
                          ? "border-border bg-elevated/30 opacity-85"
                          : "border-border bg-background"
                      }`}
                    >
                      <button
                        type="button"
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
                            <CheckCircle2 className="w-5 h-5 text-success shrink-0" />
                          ) : isLocked ? (
                            <Lock className="w-4 h-4 text-muted shrink-0" />
                          ) : isOpen ? (
                            <ChevronDown className="w-4 h-4 text-accent shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-muted shrink-0" />
                          )}
                          <div>
                            <div className="text-sm font-semibold">{ms.title}</div>
                            <div className="text-[11px] text-muted mt-0.5 flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1">
                                <Clock className="w-3 h-3" /> {ms.estimatedHours}h
                              </span>
                              <span>·</span>
                              <span>
                                {ms.tasks.filter((t) => t.completed).length}/{ms.tasks.length} tasks
                              </span>
                              {ms.prerequisiteMilestoneIds.length > 0 && (
                                <>
                                  <span>·</span>
                                  <span>
                                    Requires: {ms.prerequisiteMilestoneIds.join(", ")}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium capitalize shrink-0 ${
                            isDone
                              ? "bg-success-subtle text-success"
                              : ms.status === "in_progress"
                              ? "bg-accent-subtle text-accent"
                              : isLocked
                              ? "bg-elevated text-muted"
                              : "bg-elevated text-foreground"
                          }`}
                        >
                          {ms.status.replace("_", " ")}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="px-4 pb-4 pt-2 border-t border-border space-y-4 text-xs">
                          <p className="text-muted leading-relaxed">{ms.description}</p>

                          {/* Tasks Checklist */}
                          <div className="space-y-2">
                            <div className="font-semibold text-foreground">
                              Actionable Tasks {isLocked && "(Unlock prerequisite milestone first)"}
                            </div>
                            {ms.tasks.map((task) => (
                              <label
                                key={task.id}
                                className={`flex items-start justify-between gap-3 p-3 rounded-lg border border-border bg-surface ${
                                  isLocked ? "cursor-not-allowed" : "cursor-pointer"
                                }`}
                              >
                                <span className="flex items-start gap-2.5">
                                  <input
                                    type="checkbox"
                                    disabled={isLocked}
                                    checked={task.completed}
                                    onChange={() => handleToggleTask(task.id, task.title)}
                                    className="mt-0.5 accent-[#10B981]"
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

                          {/* Outcomes, Criteria & Resources */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                            <div className="p-3 rounded-lg bg-surface border border-border space-y-1.5">
                              <div>
                                <span className="font-semibold">Skill Outcomes: </span>
                                <span className="text-muted">{ms.skillOutcomes.join(", ")}</span>
                              </div>
                              <div>
                                <span className="font-semibold">Completion Criteria: </span>
                                <span className="text-muted">{ms.completionCriteria}</span>
                              </div>
                            </div>

                            {ms.suggestedResources.length > 0 && (
                              <div className="p-3 rounded-lg bg-surface border border-border space-y-1">
                                <div className="font-semibold">Suggested Resources</div>
                                <ul className="space-y-1 text-muted">
                                  {ms.suggestedResources.map((res, idx) => (
                                    <li key={idx} className="flex items-center justify-between gap-2">
                                      <span>
                                        {res.url ? (
                                          <a
                                            href={res.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-accent hover:underline inline-flex items-center gap-1"
                                          >
                                            {res.title}
                                            <ExternalLink className="w-3 h-3" />
                                          </a>
                                        ) : (
                                          res.title
                                        )}
                                      </span>
                                      <span className="px-1.5 py-0.5 rounded bg-elevated text-[10px] uppercase">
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
