import {
  CareerDigitalTwin,
  LearningBudget,
  ScenarioInput,
  ScenarioSimulationResult
} from "@/types/career-ops";
import { calculateRoadmapProgress } from "@/lib/domain/career-engine";

const BUDGET_LABELS: Record<LearningBudget, string> = {
  free_only: "Free resources only (₹0)",
  low_under_2000_inr: "Low budget (under ₹2,000)",
  moderate: "Moderate budget",
  flexible: "Flexible",
  undecided: "Undecided"
};

/**
 * Pure deterministic Scenario Lab simulator (`src/lib/domain/scenario-lab.ts`).
 * Evaluates hypothetical changes in weekly hours, exam pauses, budget,
 * alternative career goals, and opportunity prep WITHOUT modifying the Digital Twin.
 * Never fabricates salary projections or employment probabilities.
 */
export function simulateCareerScenario(
  twin: CareerDigitalTwin,
  input: ScenarioInput
): ScenarioSimulationResult {
  const progress = calculateRoadmapProgress(twin.activeRoadmap);
  const baselineRemainingHours = progress.remainingHours;
  const baselineWeekly = Math.max(0, twin.assessment.weeklyHoursAvailable);

  const baselineEstimatedWeeks =
    baselineRemainingHours === 0
      ? 0
      : baselineWeekly > 0
      ? Math.ceil(baselineRemainingHours / baselineWeekly)
      : null;

  const targetCareer = input.alternativeCareerId
    ? twin.recommendations.find((r) => r.id === input.alternativeCareerId) ?? null
    : null;

  const activeCareer = twin.recommendations.find(
    (r) => r.id === twin.selectedCareerId
  );

  // Determine reusable demonstrated + self-reported competencies
  const studentSkillsLower = new Set<string>([
    ...twin.assessment.existingSkills.map((s) => s.name.toLowerCase()),
    ...twin.demonstratedCompetencies.map((d) => d.skill.toLowerCase())
  ]);

  let reusableCompetencies: string[] = [];
  const additionalRequirements: string[] = [];
  let switchAdditionalHours = 0;

  if (targetCareer && targetCareer.id !== activeCareer?.id) {
    const needed = [
      ...targetCareer.prerequisites,
      ...targetCareer.potentialSkillGaps
    ];
    for (const req of needed) {
      const reqLower = req.toLowerCase();
      const matched = Array.from(studentSkillsLower).some(
        (sk) => reqLower.includes(sk) || sk.includes(reqLower)
      );
      if (matched) {
        reusableCompetencies.push(req);
      } else {
        additionalRequirements.push(req);
      }
    }
    // Conservative deterministic estimate: 6h per unaddressed prerequisite/gap
    switchAdditionalHours = Math.max(12, additionalRequirements.length * 6);
  } else {
    reusableCompetencies = twin.demonstratedCompetencies.map((d) => d.skill);
  }

  const simulatedRemainingHours = Number(
    (
      (targetCareer && targetCareer.id !== activeCareer?.id
        ? switchAdditionalHours
        : baselineRemainingHours) + Math.max(0, input.extraPrepHours)
    ).toFixed(1)
  );

  const simHours = Math.max(0, input.weeklyHours);
  const pauseWeeks = Math.max(0, Math.round(input.pauseWeeks));

  let simulatedEstimatedWeeks: number | null = null;
  if (simulatedRemainingHours === 0) {
    simulatedEstimatedWeeks = 0;
  } else if (simHours > 0) {
    simulatedEstimatedWeeks =
      pauseWeeks + Math.ceil(simulatedRemainingHours / simHours);
  }

  const budgetImplication =
    input.budget === "free_only"
      ? "Constrained to ₹0 open/official documentation, NCERT/MIT OCW/Kaggle/Skill India free tracks."
      : `Allows ${BUDGET_LABELS[input.budget]} — optional structured courses or exam fees remain discretionary, never mandatory.`;

  const tradeOffs: string[] = [];
  if (simHours === 0) {
    tradeOffs.push(
      "Setting weekly availability to 0h/week pauses timeline progress cleanly without losing completed work."
    );
  } else if (simHours < baselineWeekly) {
    tradeOffs.push(
      `Reducing study pace from ${baselineWeekly}h to ${simHours}h/wk protects school/college exam performance at the cost of a longer calendar timeline.`
    );
  } else if (simHours > baselineWeekly) {
    tradeOffs.push(
      `Increasing weekly hours (${baselineWeekly}h → ${simHours}h/wk) shortens calendar duration only if sustained without burnout.`
    );
  }

  if (pauseWeeks > 0) {
    tradeOffs.push(
      `A ${pauseWeeks}-week examination/holiday pause shifts total completion forward by ${pauseWeeks} week(s).`
    );
  }

  if (targetCareer && targetCareer.id !== activeCareer?.id) {
    tradeOffs.push(
      `Switching toward "${targetCareer.careerName}" preserves ${reusableCompetencies.length} overlapping skill(s) while introducing ${additionalRequirements.length} new area(s) to explore.`
    );
  }

  if (input.extraPrepHours > 0) {
    tradeOffs.push(
      `Adding ${input.extraPrepHours}h for ${input.extraPrepLabel || "opportunity preparation"} increases total effort.`
    );
  }

  if (tradeOffs.length === 0) {
    tradeOffs.push("Baseline parameters unchanged — maintains current steady pace.");
  }

  const scenarioSummary = targetCareer
    ? `What-if switch to "${targetCareer.careerName}" at ${simHours}h/week (${pauseWeeks} pause wk(s))`
    : `What-if schedule: ${simHours}h/week with ${pauseWeeks} pause wk(s)${
        input.extraPrepHours > 0 ? ` + ${input.extraPrepHours}h prep` : ""
      }`;

  return {
    scenarioSummary,
    baselineRemainingHours,
    simulatedRemainingHours,
    baselineEstimatedWeeks,
    simulatedEstimatedWeeks,
    skillOverlapCount: reusableCompetencies.length,
    reusableCompetencies,
    additionalRequirements,
    budgetImplication,
    assumptions: [
      `Active roadmap remaining baseline: ${baselineRemainingHours}h across incomplete tasks.`,
      `Simulated weekly capacity: ${simHours}h/week${pauseWeeks > 0 ? ` after a ${pauseWeeks}-week pause` : ""}.`,
      "Timelines are deterministic arithmetic estimates (remaining hours ÷ weekly hours), not guaranteed placement or exam outcomes."
    ],
    tradeOffs,
    uncertaintyNote:
      "Actual learning speed varies by topic difficulty and school/college workload. Approving a scenario creates a revision proposal for your review."
  };
}
