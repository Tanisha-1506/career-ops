import {
  AssessmentData,
  CareerDigitalTwin,
  CareerRecommendation,
  CareerRoadmap,
  MentorResponseAI,
  OpportunityItem,
  RoadmapRevisionProposal
} from "@/types/career-ops";
import {
  calculateRoadmapProgress,
  enforceStageFraming,
  evaluateOpportunityEligibility,
  recomputeMilestoneStatuses,
  STAGE_LABELS
} from "@/lib/domain/career-engine";
import { VERIFIED_KNOWLEDGE_RECORDS } from "@/lib/knowledge/career-kb";

/**
 * Deterministic Career Intelligence Engine (`src/lib/domain/intelligence.ts`).
 * Provides genuine, explainable offline career matching, roadmap generation,
 * adaptive replanning, opportunity readiness, and coaching grounded in the
 * Verified Career Knowledge Base (`career-kb.ts`) — decoupled from demo fixtures.
 * All outputs carry `sourceMode: "deterministic_offline"`.
 */

export function generateDeterministicRecommendations(
  assessment: AssessmentData
): { recommendations: CareerRecommendation[]; analystSummary: string } {
  const stage = assessment.educationStage;
  const studentTokens = [
    ...assessment.subjectsStudied,
    ...assessment.interests,
    ...assessment.existingSkills.map((s) => s.name),
    ...assessment.strengths,
    ...assessment.careerPreferences,
    assessment.longTermGoals
  ]
    .join(" ")
    .toLowerCase();

  // Score every stage-compatible KnowledgeRecord deterministically
  const stageCandidates = VERIFIED_KNOWLEDGE_RECORDS.filter((rec) =>
    rec.stages.includes(stage)
  );
  const pool =
    stageCandidates.length >= 3 ? stageCandidates : VERIFIED_KNOWLEDGE_RECORDS;

  const scored = pool.map((rec) => {
    let score = 0;
    const matchedSignals: string[] = [];

    for (const subj of rec.keySubjects) {
      if (studentTokens.includes(subj.toLowerCase())) {
        score += 3;
        matchedSignals.push(`Subject/interest match: ${subj}`);
      }
    }
    for (const sk of rec.coreSkills) {
      const skWords = sk.toLowerCase().split(/\s+/);
      if (skWords.some((w) => w.length > 3 && studentTokens.includes(w))) {
        score += 2;
        matchedSignals.push(`Skill/strength overlap: ${sk}`);
      }
    }
    if (studentTokens.includes(rec.domain.split("_")[0])) {
      score += 2;
    }

    return { rec, score, matchedSignals: Array.from(new Set(matchedSignals)) };
  });

  scored.sort((a, b) => b.score - a.score || a.rec.id.localeCompare(b.rec.id));
  const selected = scored.slice(0, 4);

  const studentSkillSet = new Set(
    assessment.existingSkills.map((s) => s.name.toLowerCase())
  );

  const rawRecs: CareerRecommendation[] = selected.map((entry, idx) => {
    const { rec, score, matchedSignals } = entry;
    const band: CareerRecommendation["suitabilityIndicator"]["band"] =
      score >= 5
        ? "strong_alignment"
        : score >= 2
        ? "promising_fit"
        : "worth_exploring";

    const missingSkills = rec.coreSkills.filter(
      (sk) =>
        !Array.from(studentSkillSet).some(
          (existing) =>
            existing.includes(sk.toLowerCase()) ||
            sk.toLowerCase().includes(existing)
        )
    );

    const budgetNote =
      assessment.learningBudget === "free_only" ||
      assessment.learningBudget === "low_under_2000_inr"
        ? `Compatible with your ${assessment.learningBudget.replace(/_/g, " ")} constraint (${rec.estimatedCostNote})`
        : rec.estimatedCostNote;

    return {
      id: `det-${rec.id}`,
      careerName: rec.title,
      domain: rec.domain,
      conciseDescription: rec.summary,
      isExploratoryFraming: stage === "class_10" || stage === "intermediate",
      suitabilityIndicator: {
        band,
        disclaimer:
          "Heuristic guidance only (Deterministic Knowledge Engine) — computed from subject/skill overlap and constraints, not a psychometric aptitude test.",
        contributingFactors: [
          ...(matchedSignals.slice(0, 3).length > 0
            ? matchedSignals.slice(0, 3)
            : [`Stage-appropriate pathway for ${STAGE_LABELS[stage]}`]),
          budgetNote,
          `Sized for ${assessment.weeklyHoursAvailable}h/week availability`
        ].slice(0, 5)
      },
      reasonsForSuitability: [
        matchedSignals[0] ??
          `Aligned with ${STAGE_LABELS[stage]} exploration priorities`,
        budgetNote
      ],
      relevantInterestsAndStrengths:
        assessment.interests.length > 0
          ? assessment.interests.slice(0, 4)
          : rec.keySubjects.slice(0, 3),
      prerequisites: rec.prerequisites,
      potentialSkillGaps:
        missingSkills.length > 0
          ? missingSkills.slice(0, 5)
          : ["Applied portfolio/project documentation"],
      challengesAndTradeOffs: [
        stage === "class_10"
          ? "Avoid locking into a narrow job title in Class 10; compare Class 11–12 subject combinations calmly with teachers and family."
          : "Requires consistent weekly output and verifiable artifacts rather than passive reading.",
        `Pace depends on sustaining ${assessment.weeklyHoursAvailable}h/week alongside academic commitments.`
      ],
      alternativePathways: pool
        .filter((other) => other.id !== rec.id)
        .slice(0, 3)
        .map((other) => other.title),
      importantUncertainty:
        assessment.longTermGoals === "undecided" || !assessment.longTermGoals.trim()
          ? "Your long-term goal is currently open/undecided — hands-on exploration in Phase 1 will test day-to-day fit."
          : "Day-to-day enjoyment of core domain problem-solving should be validated via a small practical project before major commitments.",
      suggestedExplorationActivity:
        idx === 0 && stage === "class_10"
          ? `Spend 2 hours exploring official ${rec.keySubjects.slice(0, 2).join(" & ")} resources (${rec.sourceUrl}) and write down 3 questions to discuss with a teacher or mentor.`
          : `Complete a 3-hour beginner mini-project exercising ${rec.coreSkills.slice(0, 2).join(" + ")} using free official resources.`,
      supportingSourceIds: [rec.id],
      status: "suggested",
      sourceMode: "deterministic_offline"
    };
  });

  return {
    recommendations: enforceStageFraming(rawRecs, stage),
    analystSummary: `Evaluated ${STAGE_LABELS[stage]} context (${assessment.weeklyHoursAvailable}h/wk, budget: ${assessment.learningBudget.replace(/_/g, " ")}) against CareerOps Verified Knowledge Base (${VERIFIED_KNOWLEDGE_RECORDS.length} primary-source pathways).`
  };
}

export function generateDeterministicRoadmap(
  careerGoal: string,
  assessment: AssessmentData,
  domain: CareerRoadmap["domain"]
): CareerRoadmap {
  const hrs = Math.max(0, assessment.weeklyHoursAvailable);
  const isClass10 =
    assessment.educationStage === "class_10" ||
    assessment.educationStage === "intermediate";

  const matchedKb =
    VERIFIED_KNOWLEDGE_RECORDS.find(
      (r) =>
        careerGoal.toLowerCase().includes(r.domain.split("_")[0]) ||
        r.domain === domain
    ) ?? VERIFIED_KNOWLEDGE_RECORDS[0];

  const coreSkills = matchedKb.coreSkills;
  const totalEstHours = isClass10 ? 24 : 44;
  const weeksNote =
    hrs === 0
      ? "Study Pause Active (0h/week) — timeline paused safely during exams/break; update weekly hours when ready."
      : `Estimated ~${Math.ceil(totalEstHours / hrs)} weeks at ${hrs}h/week (deterministic pace estimate, not a guarantee).`;

  const raw: CareerRoadmap = {
    id: `roadmap-det-${Date.now()}`,
    version: 1,
    versionLabel: "v1.0",
    createdAt: new Date().toISOString(),
    careerGoal,
    domain,
    weeklyHoursTarget: hrs,
    estimatedTotalWeeksNote: weeksNote,
    sourceMode: "deterministic_offline",
    phases: isClass10
      ? [
          {
            id: "phase-1-curiosity",
            title: "Phase 1: Low-Stress Subject & Stream Exploration",
            order: 1,
            summary:
              "Test real Class 11–12 concepts and daily activities without pressure or paid coaching.",
            milestones: [
              {
                id: "ms-1-stream-literacy",
                title: "Subject Reality Check & Stream Mapping",
                description:
                  "Inspect official NCERT Class 11–12 chapters and map which stream combinations keep your favourite options open.",
                estimatedHours: 8,
                prerequisiteMilestoneIds: [],
                skillOutcomes: [
                  coreSkills[0] ?? "Stream Literacy",
                  "Structured Note-Taking"
                ],
                suggestedResources: [
                  {
                    title: "Official Reference Source",
                    type: "official_portal",
                    cost: "free",
                    url: matchedKb.sourceUrl
                  },
                  {
                    title: "NCERT Official Textbooks Portal",
                    type: "documentation",
                    cost: "free",
                    url: "https://ncert.nic.in/textbook.php"
                  }
                ],
                completionCriteria:
                  "Write a 1-page stream comparison sheet noting 2 subjects you enjoy, 1 doubt, and options kept open.",
                status: "available",
                tasks: [
                  {
                    id: "task-1-1",
                    title: `Sample 2 introductory chapters related to ${matchedKb.keySubjects.slice(0, 2).join(" & ")}`,
                    estimatedHours: 3,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-1-2",
                    title:
                      "List prerequisites and subject combinations (MPC / BiPC / Commerce / Humanities / Vocational)",
                    estimatedHours: 2.5,
                    priority: "medium",
                    completed: false
                  },
                  {
                    id: "task-1-3",
                    title:
                      "Discuss your 1-page notes with a school teacher, family member, or mentor",
                    estimatedHours: 2.5,
                    priority: "medium",
                    completed: false
                  }
                ]
              },
              {
                id: "ms-2-mini-trial",
                title: "Hands-On Curiosity Mini-Project",
                description:
                  "Try a small practical activity to verify whether you enjoy doing the work—not just reading about it.",
                estimatedHours: 9,
                prerequisiteMilestoneIds: ["ms-1-stream-literacy"],
                skillOutcomes: [
                  coreSkills[1] ?? "Practical Inquiry",
                  "Self-Reflection"
                ],
                suggestedResources: [
                  {
                    title: "Skill India Digital Free Tracks",
                    type: "course",
                    cost: "free",
                    url: "https://www.skillindiadigital.gov.in/"
                  }
                ],
                completionCriteria:
                  "Complete 1 small observation log, diagram, spreadsheet, or beginner script and record what felt engaging vs draining.",
                status: "locked",
                tasks: [
                  {
                    id: "task-2-1",
                    title: `Complete a 4-hour beginner activity applying ${coreSkills[0] ?? "core concepts"}`,
                    estimatedHours: 4,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-2-2",
                    title:
                      "Document 3 things you learned and 1 area where you want deeper clarity",
                    estimatedHours: 5,
                    priority: "medium",
                    completed: false
                  }
                ]
              }
            ]
          },
          {
            id: "phase-2-readiness",
            title: "Phase 2: Board Balance & Opportunity Readiness",
            order: 2,
            summary:
              "Strengthen Class 10 fundamentals while preparing calmly for scholarships or exhibitions.",
            milestones: [
              {
                id: "ms-3-next-step-plan",
                title: "Board-Safe Study Habit & Scholarship Check",
                description:
                  "Align weekly exploration with Class 10 board preparation and verified student opportunities.",
                estimatedHours: 7,
                prerequisiteMilestoneIds: ["ms-2-mini-trial"],
                skillOutcomes: ["Goal Planning", coreSkills[2] ?? "Analytical Clarity"],
                suggestedResources: [
                  {
                    title: "National Scholarship Portal",
                    type: "official_portal",
                    cost: "free",
                    url: "https://scholarships.gov.in/"
                  }
                ],
                completionCriteria:
                  "Finalise your top 2 preferred Class 11 stream options plus a realistic exam-season schedule.",
                status: "locked",
                tasks: [
                  {
                    id: "task-3-1",
                    title:
                      "Review eligible Class 10/11 scholarships or science camps on official portals",
                    estimatedHours: 3,
                    priority: "medium",
                    completed: false
                  },
                  {
                    id: "task-3-2",
                    title:
                      "Review stream trade-offs in Scenario Lab before making Class 11 subject selections",
                    estimatedHours: 4,
                    priority: "high",
                    completed: false
                  }
                ]
              }
            ]
          }
        ]
      : [
          {
            id: "phase-1-foundations",
            title: "Phase 1: Core Domain Foundations & Tooling",
            order: 1,
            summary: `Build verifiable fluency in ${coreSkills.slice(0, 2).join(" & ")} using zero-cost primary resources.`,
            milestones: [
              {
                id: "ms-1-core-setup",
                title: `${coreSkills[0] ?? "Core"} Fundamentals & Structured Workflow`,
                description: `Establish repeatable fundamentals in ${matchedKb.keySubjects.slice(0, 2).join(" and ")}.`,
                estimatedHours: 12,
                prerequisiteMilestoneIds: [],
                skillOutcomes: coreSkills.slice(0, 2),
                suggestedResources: [
                  {
                    title: `${matchedKb.title} — Official Portal`,
                    type: "official_portal",
                    cost: "free",
                    url: matchedKb.sourceUrl
                  }
                ],
                completionCriteria:
                  "Produce 1 structured repository, analytical memo, or documented exercise set.",
                status: "available",
                tasks: [
                  {
                    id: "task-1-1",
                    title: `Set up workspace and review foundational concepts in ${matchedKb.keySubjects[0] ?? "your domain"}`,
                    estimatedHours: 4,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-1-2",
                    title: `Complete structured practice exercises in ${coreSkills[0] ?? "core skill"}`,
                    estimatedHours: 4,
                    priority: "medium",
                    completed: false
                  },
                  {
                    id: "task-1-3",
                    title: "Publish or archive clean notes with self-verification checks",
                    estimatedHours: 4,
                    priority: "medium",
                    completed: false
                  }
                ]
              },
              {
                id: "ms-2-applied-depth",
                title: `Applied ${coreSkills[1] ?? "Domain"} Analysis`,
                description:
                  "Apply concepts to realistic datasets, case laws, clinical papers, or design briefs.",
                estimatedHours: 16,
                prerequisiteMilestoneIds: ["ms-1-core-setup"],
                skillOutcomes: coreSkills.slice(1, 4),
                suggestedResources: [],
                completionCriteria:
                  "Complete 1 end-to-end case analysis or validated prototype with documented trade-offs.",
                status: "locked",
                tasks: [
                  {
                    id: "task-2-1",
                    title: "Select a real public problem statement or case dataset",
                    estimatedHours: 5,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-2-2",
                    title: "Execute analysis/prototype and validate edge cases",
                    estimatedHours: 6,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-2-3",
                    title: "Write concise technical/domain summary of findings and limitations",
                    estimatedHours: 5,
                    priority: "medium",
                    completed: false
                  }
                ]
              }
            ]
          },
          {
            id: "phase-2-portfolio",
            title: "Phase 2: Verifiable Portfolio & Opportunity Readiness",
            order: 2,
            summary:
              "Translate demonstrated competencies into internship, fellowship, or competition readiness.",
            milestones: [
              {
                id: "ms-3-capstone",
                title: "Public Capstone Artifact & Peer/Mentor Review",
                description:
                  "Package your work into an honest, inspectable portfolio artifact.",
                estimatedHours: 16,
                prerequisiteMilestoneIds: ["ms-2-applied-depth"],
                skillOutcomes: ["Portfolio Delivery", "Domain Communication"],
                suggestedResources: [],
                completionCriteria:
                  "Published case study or working project reviewed against target opportunity criteria.",
                status: "locked",
                tasks: [
                  {
                    id: "task-3-1",
                    title: "Assemble end-to-end capstone artifact solving a concrete domain problem",
                    estimatedHours: 10,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-3-2",
                    title: "Cross-check readiness against verified Opportunity Radar listings",
                    estimatedHours: 6,
                    priority: "medium",
                    completed: false
                  }
                ]
              }
            ]
          }
        ]
  };

  return recomputeMilestoneStatuses(raw);
}

export function generateDeterministicRevisionProposal(
  currentRoadmap: CareerRoadmap,
  newWeeklyHours: number,
  reason: string,
  extraPrepTasks: string[] = []
): RoadmapRevisionProposal {
  const safeHours = Math.max(0, newWeeklyHours);
  const prevMetrics = calculateRoadmapProgress(currentRoadmap);
  const scaleFactor =
    safeHours > 0 && safeHours < currentRoadmap.weeklyHoursTarget ? 0.85 : 1.0;

  const updatedPhases = currentRoadmap.phases.map((phase, pIdx) => ({
    ...phase,
    milestones: phase.milestones.map((ms, mIdx) => {
      const scaledTasks = ms.tasks.map((t) => ({
        ...t,
        estimatedHours: t.completed
          ? t.estimatedHours
          : Math.max(0.5, Number((t.estimatedHours * scaleFactor).toFixed(1)))
      }));

      if (
        extraPrepTasks.length > 0 &&
        pIdx === currentRoadmap.phases.length - 1 &&
        mIdx === 0
      ) {
        extraPrepTasks.forEach((prep, idx) => {
          scaledTasks.push({
            id: `task-prep-${Date.now()}-${idx}`,
            title: `[Opportunity Prep] ${prep}`,
            estimatedHours: 2.5,
            priority: "medium",
            completed: false
          });
        });
      }

      const totalMsHours = Number(
        scaledTasks.reduce((s, t) => s + t.estimatedHours, 0).toFixed(1)
      );

      return {
        ...ms,
        estimatedHours: totalMsHours,
        tasks: scaledTasks
      };
    })
  }));

  const proposedDraft: CareerRoadmap = recomputeMilestoneStatuses({
    ...currentRoadmap,
    version: currentRoadmap.version + 1,
    versionLabel: `v${currentRoadmap.version + 1}.0`,
    weeklyHoursTarget: safeHours,
    estimatedTotalWeeksNote:
      safeHours === 0
        ? "Study Pause Active (0h/week) — roadmap paused for exams/rest with all completed progress preserved."
        : `Revised deterministic pace for ${safeHours}h/week (non-guaranteed estimate; completed tasks preserved).`,
    sourceMode: "deterministic_offline",
    phases: updatedPhases
  });

  const newMetrics = calculateRoadmapProgress(proposedDraft);

  return {
    id: `prop-det-${Date.now()}`,
    createdAt: new Date().toISOString(),
    triggerReason: reason,
    status: "pending",
    sourceMode: "deterministic_offline",
    whatWillChange:
      safeHours === 0
        ? `Pauses weekly study allocation (${currentRoadmap.weeklyHoursTarget}h → 0h/week) while keeping all milestones and completed tasks intact.`
        : extraPrepTasks.length > 0
        ? `Integrates ${extraPrepTasks.length} targeted opportunity preparation task(s) and sets weekly target to ${safeHours}h/week.`
        : `Recalibrates weekly study target from ${currentRoadmap.weeklyHoursTarget}h/week to ${safeHours}h/week and right-sizes incomplete task scopes.`,
    whyItShouldChange:
      safeHours === 0
        ? "Formalising an exam or health pause prevents guilt-driven plan abandonment while protecting your completed work."
        : "Matching task scope to realistic weekly hours keeps momentum sustainable alongside school or college commitments.",
    retainedMilestoneTitles: currentRoadmap.phases.flatMap((p) =>
      p.milestones.map((m) => m.title)
    ),
    addedTasksSummary:
      extraPrepTasks.length > 0
        ? extraPrepTasks.map((t) => `[Opportunity Prep] ${t}`)
        : safeHours === 0
        ? ["0h/week pause state — no new tasks added"]
        : ["Right-sized weekly task checkpoints"],
    removedOrDeferredTasksSummary:
      safeHours === 0
        ? ["All incomplete tasks deferred until weekly hours are resumed above 0h"]
        : safeHours < currentRoadmap.weeklyHoursTarget
        ? ["Streamlined ~15% optional scope on incomplete tasks while preserving core deliverables"]
        : [],
    workloadImpact: {
      previousWeeklyHours: currentRoadmap.weeklyHoursTarget,
      proposedWeeklyHours: safeHours,
      previousTotalHours: prevMetrics.totalHours,
      proposedTotalHours: newMetrics.totalHours,
      summary:
        safeHours === 0
          ? `Weekly commitment paused (${currentRoadmap.weeklyHoursTarget}h → 0h/wk); ${newMetrics.remainingHours}h remaining when resumed.`
          : `Weekly target shifts ${currentRoadmap.weeklyHoursTarget}h → ${safeHours}h/wk; ~${newMetrics.estimatedRemainingWeeks ?? 0} week(s) remaining.`
    },
    importantTradeOffs: [
      safeHours === 0
        ? "Calendar completion pauses until you restore weekly hours above 0."
        : safeHours < currentRoadmap.weeklyHoursTarget
        ? "Extends estimated calendar duration in exchange for sustainable exam/academic balance."
        : "Higher weekly pace requires consistent schedule blocks to avoid fatigue.",
      "100% of completed tasks and DAG prerequisite relationships remain intact."
    ],
    proposedRoadmap: proposedDraft
  };
}

export function evaluateDeterministicOpportunityReadiness(
  assessment: AssessmentData,
  demonstratedSkills: string[],
  opportunities: OpportunityItem[]
): Record<
  string,
  {
    personalisedRelevanceExplanation: string;
    readinessLevel: "ready_now" | "needs_targeted_prep" | "stretch_goal";
    missingSkills: string[];
    recommendedPrepTasks: string[];
    sourceMode: "deterministic_offline";
  }
> {
  const knownSkillsLower = new Set([
    ...assessment.existingSkills.map((s) => s.name.toLowerCase()),
    ...demonstratedSkills.map((s) => s.toLowerCase()),
    ...assessment.subjectsStudied.map((s) => s.toLowerCase())
  ]);

  const out: Record<
    string,
    {
      personalisedRelevanceExplanation: string;
      readinessLevel: "ready_now" | "needs_targeted_prep" | "stretch_goal";
      missingSkills: string[];
      recommendedPrepTasks: string[];
      sourceMode: "deterministic_offline";
    }
  > = {};

  for (const opp of opportunities) {
    const elig = evaluateOpportunityEligibility(opp, assessment);
    const missing = opp.relevantSkills.filter(
      (req) =>
        !Array.from(knownSkillsLower).some(
          (have) => have.includes(req.toLowerCase()) || req.toLowerCase().includes(have)
        )
    );

    let readinessLevel: "ready_now" | "needs_targeted_prep" | "stretch_goal" =
      "needs_targeted_prep";
    if (elig.status === "ineligible") {
      readinessLevel = "stretch_goal";
    } else if (missing.length <= 1) {
      readinessLevel = "ready_now";
    } else if (missing.length >= 4) {
      readinessLevel = "stretch_goal";
    }

    out[opp.id] = {
      personalisedRelevanceExplanation:
        elig.status === "ineligible"
          ? `Stage/criteria mismatch currently (${elig.reasons[0]}). Keep on long-term radar.`
          : `Deterministic check for ${STAGE_LABELS[assessment.educationStage]}: ${
              opp.relevantSkills.length - missing.length
            }/${opp.relevantSkills.length} relevant skills matched.`,
      readinessLevel,
      missingSkills: missing.slice(0, 5),
      recommendedPrepTasks: opp.preparationRequirements.slice(0, 3),
      sourceMode: "deterministic_offline"
    };
  }

  return out;
}

export function generateDeterministicMentorReply(
  message: string,
  twin: CareerDigitalTwin
): MentorResponseAI {
  const progress = calculateRoadmapProgress(twin.activeRoadmap);
  const selectedRec = twin.recommendations.find(
    (r) => r.id === twin.selectedCareerId
  );
  const lower = message.toLowerCase();

  const wantsRevision =
    lower.includes("less time") ||
    lower.includes("exam") ||
    lower.includes("pause") ||
    lower.includes("hours") ||
    lower.includes("revise") ||
    lower.includes("busy");

  const wantsOpportunity =
    lower.includes("scholarship") ||
    lower.includes("hackathon") ||
    lower.includes("internship") ||
    lower.includes("opportunity");

  const specialistUsed = wantsRevision
    ? "plan_reviewer"
    : wantsOpportunity
    ? "opportunity_analyst"
    : twin.selectedCareerId
    ? "career_coach"
    : "career_analyst";

  const isClass10 = twin.assessment.educationStage === "class_10";

  return {
    specialistUsed,
    detectedIntent: wantsRevision
      ? "Schedule / exam pause adjustment"
      : wantsOpportunity
      ? "Opportunity readiness & eligibility"
      : "Contextual guidance from Digital Twin",
    replyMarkdown: `[Deterministic Offline Advisor — Add \`GEMINI_API_KEY\` in environment settings to enable live Gemini conversational synthesis]\n\nGrounded in **${twin.displayName}**'s Digital Twin (**${STAGE_LABELS[twin.assessment.educationStage]}**, **${twin.assessment.weeklyHoursAvailable}h/week**, budget: **${twin.assessment.learningBudget.replace(/_/g, " ")}**):\n\n- **Current Direction:** ${selectedRec?.careerName ?? twin.activeRoadmap?.careerGoal ?? "Exploring options (Undecided)"}\n- **Progress:** ${progress.completedTasks}/${progress.totalTasks} tasks complete (${progress.percentComplete}%)${progress.isPaused ? " · **Paused (0h/wk)**" : ""}\n- **Demonstrated Competencies:** ${twin.demonstratedCompetencies.length > 0 ? twin.demonstratedCompetencies.map((c) => c.skill).join(", ") : "Complete Milestone 1 to record verified evidence"}\n\n${
      wantsRevision
        ? "If board/semester exams are approaching, use **Roadmap → Update Hours** (including **0h/week** for a full exam pause) or test timelines safely in **Scenario Lab** before approving any change."
        : isClass10
        ? "At Class 10, your goal is low-risk exploration—comparing MPC, BiPC, Commerce, Humanities, and Vocational tracks through short activities and discussing insights with teachers and parents."
        : "Prioritise your single unlocked **Next Best Action** on the Command Centre to turn self-reported skills into milestone-verified competencies."
    }`,
    keyTakeaways: [
      `Weekly budget: ${twin.assessment.weeklyHoursAvailable}h/week`,
      `${progress.completedMilestones}/${progress.totalMilestones} milestones completed`,
      isClass10
        ? "Class 10 choices are exploratory — keep options open and involve trusted adults"
        : "Deterministic prerequisite checks keep your sequence realistic"
    ],
    suggestedNextSteps: [
      wantsRevision
        ? "Simulate reduced or 0h exam pause in Scenario Lab, or generate a Roadmap Revision Proposal"
        : "Complete the next unlocked task on your Command Centre / Roadmap",
      "Inspect verified portals in Opportunity Radar matching your current stage"
    ],
    suggestRoadmapRevisionReason: wantsRevision
      ? "Student requested schedule/exam workload adaptation in Mentor."
      : undefined
  };
}
