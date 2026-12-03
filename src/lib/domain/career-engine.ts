import {
  AssessmentData,
  CareerDigitalTwin,
  CareerRecommendation,
  CareerRoadmap,
  EducationStage,
  EligibilityResult,
  MomentumStats,
  OpportunityItem,
  RoadmapMilestone,
  RoadmapProgressMetrics,
  WeeklyActionPlan
} from "@/types/career-ops";

export const STAGE_LABELS: Record<EducationStage, string> = {
  class_10: "Class 10 (Secondary Exploration)",
  intermediate: "Intermediate / Class 11–12 / Diploma",
  undergraduate: "Undergraduate (Years 1–3)",
  final_year: "Final-Year Undergraduate",
  graduate_early_career: "Graduate / Early-Career Professional"
};

export function createEmptyDigitalTwin(
  profileId = "default-student",
  displayName = "Explorer"
): CareerDigitalTwin {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    profileId,
    displayName,
    isDemoProfile: false,
    createdAt: now,
    updatedAt: now,
    assessmentCompleted: false,
    assessment: {
      educationStage: "undergraduate",
      subjectsStudied: [],
      interests: [],
      existingSkills: [],
      strengths: [],
      careerPreferences: [],
      longTermGoals: "undecided",
      weeklyHoursAvailable: 10,
      learningBudget: "free_only",
      location: "",
      constraints: [],
      preferredLearningStyle: "project_based",
      followUpQA: []
    },
    selectedCareerId: null,
    recommendations: [],
    analystSummary: "",
    activeRoadmap: null,
    roadmapVersions: [],
    proposals: [],
    weeklyPlan: null,
    savedOpportunityIds: [],
    opportunityReadinessCache: {},
    mentorMessages: [],
    progressEvents: [
      {
        id: `evt-${Date.now()}`,
        timestamp: now,
        type: "profile_created",
        summary: `Initialized local Career Digital Twin (${displayName}).`
      }
    ]
  };
}

/**
 * Enforces exploratory guidance framing for Class 10 and Intermediate students
 * so recommendations are never presented as rigid life lock-in.
 */
export function enforceStageFraming(
  recommendations: CareerRecommendation[],
  stage: EducationStage
): CareerRecommendation[] {
  const isEarlyStage = stage === "class_10" || stage === "intermediate";
  return recommendations.map((rec) => {
    const baseDisclaimer =
      "Heuristic guidance only — derived from your stated interests, skills, and constraints, not a clinical or psychometric aptitude score.";
    const earlyNote = isEarlyStage
      ? " At your educational stage, treat this pathway as low-risk exploration rather than an irreversible career commitment."
      : "";
    return {
      ...rec,
      isExploratoryFraming: isEarlyStage ? true : rec.isExploratoryFraming,
      suitabilityIndicator: {
        ...rec.suitabilityIndicator,
        disclaimer: rec.suitabilityIndicator.disclaimer.includes("Heuristic")
          ? `${rec.suitabilityIndicator.disclaimer}${isEarlyStage && !rec.suitabilityIndicator.disclaimer.includes("exploration") ? earlyNote : ""}`
          : `${baseDisclaimer}${earlyNote}`
      }
    };
  });
}

/**
 * Deterministically recomputes every milestone's status based on task completion
 * and prerequisite milestone completion.
 */
export function recomputeMilestoneStatuses(roadmap: CareerRoadmap): CareerRoadmap {
  const rawMilestones: RoadmapMilestone[] = roadmap.phases.flatMap((p) => p.milestones);
  const completedIds = new Set<string>();

  for (const m of rawMilestones) {
    if (m.tasks.length > 0 && m.tasks.every((t) => t.completed)) {
      completedIds.add(m.id);
    }
  }

  const validIds = new Set(rawMilestones.map((m) => m.id));

  return {
    ...roadmap,
    phases: roadmap.phases
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((phase) => ({
        ...phase,
        milestones: phase.milestones.map((milestone) => {
          const allTasksDone =
            milestone.tasks.length > 0 && milestone.tasks.every((t) => t.completed);
          if (allTasksDone) {
            return {
              ...milestone,
              status: "completed",
              completedAt: milestone.completedAt ?? new Date().toISOString()
            };
          }

          const relevantPrereqs = milestone.prerequisiteMilestoneIds.filter((id) =>
            validIds.has(id)
          );
          const unmetPrereq = relevantPrereqs.some((id) => !completedIds.has(id));
          if (unmetPrereq) {
            return {
              ...milestone,
              status: "locked",
              completedAt: undefined
            };
          }

          const anyTaskDone = milestone.tasks.some((t) => t.completed);
          return {
            ...milestone,
            status: anyTaskDone ? "in_progress" : "available",
            completedAt: undefined
          };
        })
      }))
  };
}

export function toggleTaskCompletion(
  roadmap: CareerRoadmap,
  taskId: string
): {
  updatedRoadmap: CareerRoadmap;
  error?: string;
  taskCompleted?: boolean;
  newlyCompletedMilestone?: RoadmapMilestone;
} {
  const normalized = recomputeMilestoneStatuses(roadmap);
  let targetMilestone: RoadmapMilestone | undefined;

  for (const phase of normalized.phases) {
    for (const m of phase.milestones) {
      if (m.tasks.some((t) => t.id === taskId)) {
        targetMilestone = m;
        break;
      }
    }
  }

  if (!targetMilestone) {
    return { updatedRoadmap: normalized, error: "Task not found in active roadmap." };
  }

  if (targetMilestone.status === "locked") {
    return {
      updatedRoadmap: normalized,
      error: "Complete prerequisite milestones first before unlocking this milestone's tasks."
    };
  }

  const wasMilestoneCompleted = targetMilestone.status === "completed";
  let toggledState = false;
  const now = new Date().toISOString();

  const mutated: CareerRoadmap = {
    ...normalized,
    phases: normalized.phases.map((phase) => ({
      ...phase,
      milestones: phase.milestones.map((m) => ({
        ...m,
        tasks: m.tasks.map((t) => {
          if (t.id !== taskId) return t;
          toggledState = !t.completed;
          return {
            ...t,
            completed: toggledState,
            completedAt: toggledState ? now : undefined
          };
        })
      }))
    }))
  };

  const recomputed = recomputeMilestoneStatuses(mutated);
  let newlyCompletedMilestone: RoadmapMilestone | undefined;

  if (!wasMilestoneCompleted && toggledState) {
    const afterMilestone = recomputed.phases
      .flatMap((p) => p.milestones)
      .find((m) => m.id === targetMilestone!.id);
    if (afterMilestone?.status === "completed") {
      newlyCompletedMilestone = afterMilestone;
    }
  }

  return {
    updatedRoadmap: recomputed,
    taskCompleted: toggledState,
    newlyCompletedMilestone
  };
}

export function calculateRoadmapProgress(roadmap: CareerRoadmap | null): RoadmapProgressMetrics {
  if (!roadmap) {
    return {
      totalMilestones: 0,
      completedMilestones: 0,
      inProgressMilestones: 0,
      lockedMilestones: 0,
      totalTasks: 0,
      completedTasks: 0,
      totalHours: 0,
      completedHours: 0,
      remainingHours: 0,
      percentComplete: 0,
      estimatedRemainingWeeks: null
    };
  }

  const normalized = recomputeMilestoneStatuses(roadmap);
  const milestones = normalized.phases.flatMap((p) => p.milestones);
  const tasks = milestones.flatMap((m) => m.tasks);

  const totalMilestones = milestones.length;
  const completedMilestones = milestones.filter((m) => m.status === "completed").length;
  const inProgressMilestones = milestones.filter((m) => m.status === "in_progress").length;
  const lockedMilestones = milestones.filter((m) => m.status === "locked").length;

  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.completed).length;

  const totalHours = Number(
    tasks.reduce((sum, t) => sum + t.estimatedHours, 0).toFixed(1)
  );
  const completedHours = Number(
    tasks
      .filter((t) => t.completed)
      .reduce((sum, t) => sum + t.estimatedHours, 0)
      .toFixed(1)
  );
  const remainingHours = Number(Math.max(0, totalHours - completedHours).toFixed(1));

  const percentComplete =
    totalHours > 0
      ? Math.round((completedHours / totalHours) * 100)
      : totalTasks > 0
      ? Math.round((completedTasks / totalTasks) * 100)
      : 0;

  const estimatedRemainingWeeks =
    roadmap.weeklyHoursTarget > 0
      ? Math.max(1, Math.ceil(remainingHours / roadmap.weeklyHoursTarget))
      : null;

  return {
    totalMilestones,
    completedMilestones,
    inProgressMilestones,
    lockedMilestones,
    totalTasks,
    completedTasks,
    totalHours,
    completedHours,
    remainingHours,
    percentComplete,
    estimatedRemainingWeeks
  };
}

/**
 * Deterministically ensures a WeeklyActionPlan never allocates more hours
 * than the student's stated weeklyHoursAvailable.
 */
export function enforceWeeklyHoursCap(
  plan: WeeklyActionPlan,
  weeklyHoursAvailable: number
): WeeklyActionPlan {
  const budget = Math.max(1, weeklyHoursAvailable);
  let runningTotal = 0;
  const prioritySorted = [...plan.items].sort((a, b) => {
    if (a.priority === b.priority) return 0;
    return a.priority === "high" ? -1 : 1;
  });

  const fittedItems = [];
  for (const item of prioritySorted) {
    if (runningTotal >= budget) break;
    const remaining = Number((budget - runningTotal).toFixed(1));
    if (remaining < 0.5) break;
    const adjustedHours = Number(Math.min(item.hours, remaining).toFixed(1));
    fittedItems.push({
      ...item,
      hours: adjustedHours
    });
    runningTotal = Number((runningTotal + adjustedHours).toFixed(1));
  }

  if (fittedItems.length === 0 && plan.items.length > 0) {
    fittedItems.push({
      ...plan.items[0],
      hours: Number(Math.min(plan.items[0].hours, budget).toFixed(1))
    });
    runningTotal = fittedItems[0].hours;
  }

  return {
    ...plan,
    availableHoursBudget: budget,
    allocatedHoursTotal: runningTotal,
    nextBestAction: {
      ...plan.nextBestAction,
      estimatedHours: Number(
        Math.min(plan.nextBestAction.estimatedHours, budget).toFixed(1)
      )
    },
    items: fittedItems
  };
}

/**
 * Deterministically derives a fallback or refreshed Next Best Action directly
 * from the first available incomplete roadmap task.
 */
export function getDeterministicNextBestAction(roadmap: CareerRoadmap | null): {
  title: string;
  rationale: string;
  estimatedHours: number;
  linkedMilestoneId?: string;
} | null {
  if (!roadmap) return null;
  const normalized = recomputeMilestoneStatuses(roadmap);
  for (const phase of normalized.phases) {
    for (const milestone of phase.milestones) {
      if (milestone.status === "available" || milestone.status === "in_progress") {
        const nextTask = milestone.tasks.find((t) => !t.completed);
        if (nextTask) {
          return {
            title: nextTask.title,
            rationale: `Next unlocked step in "${milestone.title}" (${phase.title}) — unlocks ${milestone.skillOutcomes.slice(0, 2).join(", ")}.`,
            estimatedHours: nextTask.estimatedHours,
            linkedMilestoneId: milestone.id
          };
        }
      }
    }
  }
  return null;
}

/**
 * Deterministic eligibility evaluation:
 * - Unknown eligibility remains strictly "unknown".
 * - Known stage mismatches return "ineligible".
 * - Known stage match returns "eligible" (noting any skill preparation needed).
 */
export function evaluateOpportunityEligibility(
  opportunity: OpportunityItem,
  assessment: AssessmentData
): EligibilityResult {
  const elig = opportunity.knownEligibility;
  if (!elig.isKnown) {
    return {
      status: "unknown",
      reasons: [
        "Eligibility rules depend on the specific cycle/cohort; verify directly on the official source portal."
      ]
    };
  }

  const reasons: string[] = [];
  if (elig.allowedStages && elig.allowedStages.length > 0) {
    if (!elig.allowedStages.includes(assessment.educationStage)) {
      const allowedNames = elig.allowedStages.map((s) => STAGE_LABELS[s]).join(", ");
      return {
        status: "ineligible",
        reasons: [
          `Requires stage: ${allowedNames}. Current profile stage: ${STAGE_LABELS[assessment.educationStage]}.`
        ]
      };
    }
    reasons.push(`Matches your current stage (${STAGE_LABELS[assessment.educationStage]}).`);
  }

  if (elig.locationRestriction) {
    const loc = assessment.location.trim().toLowerCase();
    const reqLoc = elig.locationRestriction.toLowerCase();
    if (!loc) {
      return {
        status: "unknown",
        reasons: [
          ...reasons,
          `Location requirement (${elig.locationRestriction}) cannot be verified because profile location is blank.`
        ]
      };
    }
    if (!loc.includes(reqLoc) && !(reqLoc === "india" && (loc.includes("india") || loc.includes("hyderabad") || loc.includes("bengaluru") || loc.includes("mumbai") || loc.includes("delhi") || loc.includes("chennai")))) {
      return {
        status: "unknown",
        reasons: [
          ...reasons,
          `Verify residency/institution location requirement (${elig.locationRestriction}).`
        ]
      };
    }
    reasons.push(`Location aligns with ${elig.locationRestriction}.`);
  }

  if (reasons.length === 0) {
    return {
      status: "unknown",
      reasons: ["Specific cycle criteria must be confirmed on the official portal."]
    };
  }

  return {
    status: "eligible",
    reasons
  };
}

/**
 * Applies an approved RoadmapRevisionProposal while preserving completed tasks
 * and storing the previous activeRoadmap in roadmapVersions[].
 */
export function applyApprovedProposal(
  twin: CareerDigitalTwin,
  proposalId: string
): CareerDigitalTwin {
  const proposal = twin.proposals.find((p) => p.id === proposalId);
  if (!proposal || proposal.status !== "pending") {
    return twin;
  }

  const now = new Date().toISOString();
  const previousRoadmap = twin.activeRoadmap;

  // Preserve task completion by matching task ID or normalized task title
  const completedTaskKeys = new Set<string>();
  if (previousRoadmap) {
    for (const phase of previousRoadmap.phases) {
      for (const m of phase.milestones) {
        for (const t of m.tasks) {
          if (t.completed) {
            completedTaskKeys.add(`id:${t.id}`);
            completedTaskKeys.add(`title:${t.title.trim().toLowerCase()}`);
          }
        }
      }
    }
  }

  const nextVersionNumber = previousRoadmap ? previousRoadmap.version + 1 : 1;
  const mergedProposed: CareerRoadmap = recomputeMilestoneStatuses({
    ...proposal.proposedRoadmap,
    version: nextVersionNumber,
    versionLabel: `v${nextVersionNumber}.0`,
    createdAt: now,
    phases: proposal.proposedRoadmap.phases.map((phase) => ({
      ...phase,
      milestones: phase.milestones.map((m) => ({
        ...m,
        tasks: m.tasks.map((t) => {
          const wasDone =
            t.completed ||
            completedTaskKeys.has(`id:${t.id}`) ||
            completedTaskKeys.has(`title:${t.title.trim().toLowerCase()}`);
          return {
            ...t,
            completed: wasDone,
            completedAt: wasDone ? t.completedAt ?? now : undefined
          };
        })
      }))
    }))
  });

  // Update skills if milestones are completed
  const updatedVersions = previousRoadmap
    ? [previousRoadmap, ...twin.roadmapVersions]
    : twin.roadmapVersions;

  return {
    ...twin,
    updatedAt: now,
    assessment: {
      ...twin.assessment,
      weeklyHoursAvailable: mergedProposed.weeklyHoursTarget
    },
    activeRoadmap: mergedProposed,
    roadmapVersions: updatedVersions,
    proposals: twin.proposals.map((p) =>
      p.id === proposalId
        ? { ...p, status: "approved", decidedAt: now }
        : p
    ),
    progressEvents: [
      {
        id: `evt-${Date.now()}`,
        timestamp: now,
        type: "proposal_approved",
        summary: `Approved roadmap revision ${mergedProposed.versionLabel} (${proposal.triggerReason}).`
      },
      ...twin.progressEvents
    ]
  };
}

export function rejectProposal(
  twin: CareerDigitalTwin,
  proposalId: string
): CareerDigitalTwin {
  const proposal = twin.proposals.find((p) => p.id === proposalId);
  if (!proposal || proposal.status !== "pending") return twin;

  const now = new Date().toISOString();
  return {
    ...twin,
    updatedAt: now,
    proposals: twin.proposals.map((p) =>
      p.id === proposalId ? { ...p, status: "rejected", decidedAt: now } : p
    ),
    progressEvents: [
      {
        id: `evt-${Date.now()}`,
        timestamp: now,
        type: "proposal_rejected",
        summary: `Declined proposed roadmap revision (${proposal.triggerReason}); active roadmap unchanged.`
      },
      ...twin.progressEvents
    ]
  };
}

export function computeMomentumStats(twin: CareerDigitalTwin): MomentumStats {
  const progress = calculateRoadmapProgress(twin.activeRoadmap);
  let xp = 0;
  if (twin.assessmentCompleted) xp += 100;
  if (twin.selectedCareerId) xp += 150;
  xp += progress.completedTasks * 40;
  xp += progress.completedMilestones * 120;
  xp += twin.proposals.filter((p) => p.status === "approved").length * 60;

  const level = Math.floor(xp / 250) + 1;
  const titles = [
    "Signal Seeker",
    "Pathway Explorer",
    "Focused Builder",
    "Milestone Navigator",
    "Career Architect",
    "Domain Vanguard"
  ];
  const levelTitle = titles[Math.min(level - 1, titles.length - 1)];

  let clarityScoreLabel = "Onboarding Needed";
  if (twin.assessmentCompleted && !twin.selectedCareerId) {
    clarityScoreLabel = "Exploring Pathways";
  } else if (twin.selectedCareerId && !twin.activeRoadmap) {
    clarityScoreLabel = "Direction Chosen";
  } else if (twin.activeRoadmap && progress.completedTasks === 0) {
    clarityScoreLabel = "Roadmap Ready";
  } else if (twin.activeRoadmap && progress.completedTasks > 0) {
    clarityScoreLabel = "Active Execution";
  }

  return {
    xp,
    level,
    levelTitle,
    completedTasksCount: progress.completedTasks,
    completedMilestonesCount: progress.completedMilestones,
    clarityScoreLabel
  };
}
