import {
  CareerDigitalTwin,
  CareerRoadmap,
  WeeklyActionPlan,
  WeeklyPlanItem
} from "@/types/career-ops";
import { recomputeMilestoneStatuses } from "@/lib/domain/career-engine";

const PRIORITY_RANK: Record<WeeklyPlanItem["priority"], number> = {
  high: 0,
  medium: 1,
  low: 2
};

const CATEGORY_RANK: Record<WeeklyPlanItem["category"], number> = {
  milestone_task: 0,
  skill_gap: 1,
  opportunity_prep: 2,
  exploration: 3
};

/**
 * Deterministically ranks and packs weekly action items within a student's
 * stated weeklyHoursAvailable (including 0-hour exam/break pause periods).
 * Never silently shrinks a 4h task to 0.5h — defers items that exceed remaining budget
 * unless no smaller item fits and partial progress (> 50% of task or >= 1h) is explicit.
 */
export function enforceWeeklyHoursCap(
  plan: WeeklyActionPlan,
  weeklyHoursAvailable: number
): WeeklyActionPlan {
  const budget = Math.max(0, Number(weeklyHoursAvailable) || 0);

  if (budget === 0) {
    return {
      ...plan,
      isPaused: true,
      availableHoursBudget: 0,
      allocatedHoursTotal: 0,
      deferredTasksCount: plan.items.length,
      weekFocus: "Study Pause Active (0h/week) — Rest, Exams, or Priority Break",
      nextBestAction: {
        title: "Resume when ready — active roadmap progress safely preserved",
        rationale:
          "Your weekly budget is set to 0 hours. Completed milestones remain saved; update weekly hours when your schedule opens.",
        estimatedHours: 0
      },
      items: []
    };
  }

  const sorted = [...plan.items].sort((a, b) => {
    const pDiff = PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    if (pDiff !== 0) return pDiff;
    const cDiff = CATEGORY_RANK[a.category] - CATEGORY_RANK[b.category];
    if (cDiff !== 0) return cDiff;
    return a.hours - b.hours;
  });

  let runningTotal = 0;
  let deferredTasksCount = 0;
  const fittedItems: WeeklyPlanItem[] = [];

  for (const item of sorted) {
    const remaining = Number((budget - runningTotal).toFixed(1));
    if (remaining < 0.5) {
      deferredTasksCount++;
      continue;
    }

    if (item.hours <= remaining) {
      fittedItems.push(item);
      runningTotal = Number((runningTotal + item.hours).toFixed(1));
    } else if (fittedItems.length === 0 && remaining >= 1) {
      // First high-priority item exceeds budget: explicitly split into a bounded Sprint Part 1
      fittedItems.push({
        ...item,
        hours: remaining,
        fitNote: `Scoped Sprint Part 1 (${remaining}h of ${item.hours}h total task effort)`
      });
      runningTotal = Number((runningTotal + remaining).toFixed(1));
    } else {
      deferredTasksCount++;
    }
  }

  return {
    ...plan,
    isPaused: false,
    availableHoursBudget: budget,
    allocatedHoursTotal: runningTotal,
    deferredTasksCount,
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
 * Pure deterministic weekly scheduler grounded in the student's active roadmap,
 * unlocked prerequisite tasks, exploration stage, and unavailable exam/break days.
 */
export function buildDeterministicWeeklyPlan(
  twin: CareerDigitalTwin
): WeeklyActionPlan {
  const budget = Math.max(0, twin.assessment.weeklyHoursAvailable);
  const now = new Date().toISOString();
  const roadmap: CareerRoadmap | null = twin.activeRoadmap;

  if (budget === 0) {
    return enforceWeeklyHoursCap(
      {
        id: `wk-det-${Date.now()}`,
        generatedAt: now,
        weekFocus: "Study Pause Active",
        isPaused: true,
        availableHoursBudget: 0,
        allocatedHoursTotal: 0,
        deferredTasksCount: 0,
        nextBestAction: {
          title: "Study pause active",
          rationale: "0 hours/week selected.",
          estimatedHours: 0
        },
        items: [],
        sourceMode: "deterministic_offline"
      },
      0
    );
  }

  const candidateItems: WeeklyPlanItem[] = [];
  let primaryMilestoneId: string | undefined;
  let primaryRationale =
    "Complete one concrete low-risk exploration step aligned with your current interests.";

  if (roadmap) {
    const normalized = recomputeMilestoneStatuses(roadmap);
    for (const phase of normalized.phases) {
      for (const ms of phase.milestones) {
        if (ms.status === "available" || ms.status === "in_progress") {
          for (const task of ms.tasks) {
            if (!task.completed) {
              if (!primaryMilestoneId) {
                primaryMilestoneId = ms.id;
                primaryRationale = `Next unlocked prerequisite task in "${ms.title}" (${phase.title}).`;
              }
              candidateItems.push({
                id: `wpi-${task.id}`,
                title: task.title,
                category: "milestone_task",
                hours: task.estimatedHours,
                priority: ms.status === "in_progress" ? "high" : task.priority ?? "medium",
                completed: false,
                linkedTaskId: task.id
              });
            }
          }
        }
      }
    }
  }

  if (candidateItems.length === 0) {
    const topRec =
      twin.recommendations.find((r) => r.id === twin.selectedCareerId) ??
      twin.recommendations[0];
    candidateItems.push({
      id: "wpi-explore-1",
      title:
        topRec?.suggestedExplorationActivity ??
        "Complete a 2-hour hands-on exploration activity in your top area of curiosity",
      category: "exploration",
      hours: Math.min(2.5, budget),
      priority: "high",
      completed: false
    });
    primaryRationale = "Exploratory activity derived deterministically from your current profile.";
  }

  if (budget >= 3) {
    candidateItems.push({
      id: "wpi-reflection",
      title: "Log progress notes, verify understanding, and review blockers",
      category: "skill_gap",
      hours: 1,
      priority: "low",
      completed: false
    });
  }

  const unavailableNote =
    twin.assessment.unavailableDates.length > 0
      ? ` (respecting blocked dates: ${twin.assessment.unavailableDates.slice(0, 2).join(", ")})`
      : "";

  const first = candidateItems[0];
  const rawPlan: WeeklyActionPlan = {
    id: `wk-det-${Date.now()}`,
    generatedAt: now,
    weekFocus: roadmap
      ? `Execute unlocked milestones for ${roadmap.careerGoal} within ${budget}h${unavailableNote}`
      : `Structured exploration sprint within ${budget}h${unavailableNote}`,
    isPaused: false,
    availableHoursBudget: budget,
    allocatedHoursTotal: 0,
    deferredTasksCount: 0,
    nextBestAction: {
      title: first.title,
      rationale: primaryRationale,
      estimatedHours: first.hours,
      linkedMilestoneId: primaryMilestoneId
    },
    items: candidateItems,
    sourceMode: "deterministic_offline"
  };

  return enforceWeeklyHoursCap(rawPlan, budget);
}

/**
 * Generates a lightweight RFC 5545 `.ics` calendar export for the student's
 * scheduled weekly plan items, skipping any blocked/unavailable dates.
 */
export function generateWeeklyPlanIcs(
  plan: WeeklyActionPlan,
  careerGoal: string,
  unavailableDates: string[] = []
): string {
  const blocked = new Set(unavailableDates.map((d) => d.trim()));
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CareerOps//Weekly Planner 2.0//EN",
    "CALSCALE:GREGORIAN"
  ];

  const baseDate = new Date();
  let dayOffset = 1;

  for (let i = 0; i < plan.items.length; i++) {
    const item = plan.items[i];
    if (item.completed) continue;

    // Advance past any blocked ISO date (YYYY-MM-DD)
    let eventDate = new Date(baseDate.getTime() + dayOffset * 86_400_000);
    let safety = 0;
    while (blocked.has(eventDate.toISOString().slice(0, 10)) && safety < 14) {
      dayOffset++;
      safety++;
      eventDate = new Date(baseDate.getTime() + dayOffset * 86_400_000);
    }

    const dateCompact = eventDate.toISOString().slice(0, 10).replace(/-/g, "");
    const durationMinutes = Math.max(30, Math.round(item.hours * 60));
    const startHour = 18; // Default 6:00 PM local study slot
    const endTotalMinutes = startHour * 60 + durationMinutes;
    const endHour = Math.min(23, Math.floor(endTotalMinutes / 60));
    const endMin = endTotalMinutes % 60;

    const pad = (n: number) => String(n).padStart(2, "0");
    const dtStart = `${dateCompact}T${pad(startHour)}0000`;
    const dtEnd = `${dateCompact}T${pad(endHour)}${pad(endMin)}00`;

    const cleanSummary = item.title.replace(/[,;\n\r]/g, " ").slice(0, 140);
    const cleanDesc = `CareerOps (${careerGoal}) — Priority: ${item.priority}, Est: ${item.hours}h`.replace(
      /[,;\n\r]/g,
      " "
    );

    lines.push(
      "BEGIN:VEVENT",
      `UID:careerops-${plan.id}-${i}@careerops.local`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
      `DTSTART:${dtStart}`,
      `DTEND:${dtEnd}`,
      `SUMMARY:${cleanSummary}`,
      `DESCRIPTION:${cleanDesc}`,
      "END:VEVENT"
    );

    dayOffset++;
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
