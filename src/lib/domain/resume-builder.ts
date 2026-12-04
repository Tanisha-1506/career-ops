import {
  CareerDigitalTwin,
  ResumeDraft,
  ResumeEducationEntry,
  ResumeProjectEntry,
  ResumeTemplateMode
} from "@/types/forge";
import { STAGE_LABELS } from "@/lib/domain/career-engine";
import { CURATED_OPPORTUNITIES } from "@/lib/domain/opportunities-catalog";
import { isSafeExternalUrl } from "@/lib/security/guardrails";

export type ResumeReadinessReport = {
  targetLabel: string;
  matchedKeywords: string[];
  missingKeywords: string[];
  verifiedMilestonesCount: number;
  completenessScorePercent: number;
  completenessChecks: Array<{
    id: string;
    label: string;
    passed: boolean;
    tip: string;
  }>;
};

export const RESUME_TEMPLATE_LABELS: Record<ResumeTemplateMode, string> = {
  ats_internship_resume: "ATS Career & Internship Resume",
  academic_scholarship_cv: "Student Scholarship & Academic CV",
  proof_of_work_brief: "Project & Proof-of-Work Brief"
};

function defaultTemplateForStage(
  stage: CareerDigitalTwin["assessment"]["educationStage"]
): ResumeTemplateMode {
  return stage === "class_10" || stage === "intermediate"
    ? "academic_scholarship_cv"
    : "ats_internship_resume";
}

function cleanDisplayName(rawName: string): string {
  return rawName.replace(/\s*\(Demo[^)]*\)/i, "").trim() || "Student Explorer";
}

function extractCompletedMilestoneEntries(
  twin: CareerDigitalTwin
): ResumeProjectEntry[] {
  const roadmap = twin.activeRoadmap;
  if (!roadmap) return [];

  const entries: ResumeProjectEntry[] = [];
  for (const phase of roadmap.phases) {
    for (const ms of phase.milestones) {
      if (ms.status === "completed") {
        const completedTaskTitles = ms.tasks
          .filter((t) => t.completed)
          .slice(0, 3)
          .map((t) => `Executed: ${t.title} (${t.estimatedHours}h).`);

        const bullets = [
          `Delivered milestone outcome (${ms.estimatedHours}h structured sprint): ${ms.completionCriteria}`,
          ...completedTaskTitles
        ].slice(0, 4);

        entries.push({
          id: `res-ms-${ms.id}`,
          title: ms.title,
          subtitle: `Forge Verified Milestone · ${phase.title.replace(/^Phase \d+:\s*/i, "")}`,
          period: ms.completedAt
            ? new Date(ms.completedAt).getFullYear().toString()
            : new Date().getFullYear().toString(),
          linkUrl: "",
          bullets,
          isVerifiedFromTwin: true,
          sourceMilestoneId: ms.id
        });
      }
    }
  }
  return entries;
}

/**
 * Deterministically synthesises an honest, stage-appropriate initial ResumeDraft
 * directly from the student's Career Digital Twin without fabricating employers,
 * GPAs, or uncompleted projects.
 */
export function buildResumeFromTwin(twin: CareerDigitalTwin): ResumeDraft {
  const now = new Date().toISOString();
  const stage = twin.assessment.educationStage;
  const templateMode = defaultTemplateForStage(stage);
  const name = cleanDisplayName(twin.displayName);

  const selectedRec =
    twin.recommendations.find((r) => r.id === twin.selectedCareerId) ??
    twin.recommendations[0];
  const targetDirection =
    twin.activeRoadmap?.careerGoal ??
    selectedRec?.careerName ??
    "Multi-Disciplinary Academic & Career Exploration";

  const headline =
    stage === "class_10" || stage === "intermediate"
      ? `${STAGE_LABELS[stage]} · Exploring ${targetDirection}`
      : `${STAGE_LABELS[stage]} · Aspiring ${targetDirection}`;

  const topSubjects = twin.assessment.subjectsStudied.slice(0, 4).join(", ");
  const topStrengths = twin.assessment.strengths.slice(0, 3).join(", ");
  const verifiedSkills = twin.demonstratedCompetencies.map((c) => c.skill);

  const summary =
    stage === "class_10" || stage === "intermediate"
      ? `Focused ${STAGE_LABELS[stage].toLowerCase()} building strong academic foundations in ${
          topSubjects || "core school subjects"
        } while exploring ${targetDirection} through structured ${
          twin.assessment.weeklyHoursAvailable
        }h/week hands-on projects${
          topStrengths ? ` and strengths in ${topStrengths.toLowerCase()}` : ""
        }.`
      : `Motivated ${STAGE_LABELS[stage].toLowerCase()} pursuing ${targetDirection}, combining coursework in ${
          topSubjects || "foundational subjects"
        }${
          verifiedSkills.length > 0
            ? ` with milestone-demonstrated competencies in ${verifiedSkills.slice(0, 3).join(", ")}`
            : ""
        } and disciplined ${twin.assessment.weeklyHoursAvailable}h/week execution.`;

  const defaultEducation: ResumeEducationEntry = {
    id: "edu-primary-1",
    institution:
      stage === "class_10"
        ? "Secondary School (Class 10 Board Track)"
        : stage === "intermediate"
        ? "Senior Secondary / Junior College (Class 11–12 / Diploma)"
        : "University / Undergraduate Institution",
    credential: `${STAGE_LABELS[stage]}${
      topSubjects ? ` — ${topSubjects}` : ""
    }`.slice(0, 160),
    year: `${new Date().getFullYear()} (Current)`,
    scoreNote: ""
  };

  const verifiedEntries = extractCompletedMilestoneEntries(twin);
  const starterProjects: ResumeProjectEntry[] =
    verifiedEntries.length > 0
      ? verifiedEntries
      : [
          {
            id: "res-starter-1",
            title: `${targetDirection.slice(0, 90)} — Structured Foundation Portfolio`,
            subtitle:
              stage === "class_10" || stage === "intermediate"
                ? "Academic & Curiosity Exploration Log"
                : "Independent Domain Casework & Lab Practice",
            period: `${new Date().getFullYear()} (Active)`,
            linkUrl: "",
            bullets: [
              `Applying ${
                twin.assessment.existingSkills
                  .slice(0, 3)
                  .map((s) => s.name)
                  .join(", ") ||
                topSubjects ||
                "foundational analytical methods"
              } across structured weekly sprints (${twin.assessment.weeklyHoursAvailable}h/week).`,
              twin.activeRoadmap?.phases[0]?.milestones[0]?.completionCriteria
                ? `Current milestone deliverable target: ${twin.activeRoadmap.phases[0].milestones[0].completionCriteria}`
                : "Documenting reproducible notes, problem breakdowns, and verified domain exercises."
            ],
            isVerifiedFromTwin: false
          }
        ];

  const defaultAchievements: string[] = [];
  if (twin.demonstratedCompetencies.length > 0) {
    defaultAchievements.push(
      `Earned ${twin.demonstratedCompetencies.length} milestone-demonstrated competency badge(s) in Forge (${twin.demonstratedCompetencies
        .slice(0, 3)
        .map((d) => d.skill)
        .join(", ")}).`
    );
  }
  if (twin.assessment.strengths.length > 0) {
    defaultAchievements.push(
      `Core working strengths: ${twin.assessment.strengths.slice(0, 3).join(" · ")}.`
    );
  }

  return {
    templateMode,
    fullName: name.slice(0, 100),
    headline: headline.slice(0, 160),
    email: "",
    location: twin.assessment.location || "",
    portfolioOrGithubUrl: "",
    linkedinUrl: "",
    summary: summary.slice(0, 650),
    targetOpportunityId: twin.savedOpportunityIds[0] ?? null,
    includeInProgressRoadmap: true,
    educationEntries: [defaultEducation],
    projectsAndProof: starterProjects.slice(0, 10),
    achievements: defaultAchievements,
    updatedAt: now
  };
}

/**
 * Pulls any newly completed roadmap milestones into an existing ResumeDraft
 * without overwriting custom student-written projects or edits.
 */
export function syncCompletedMilestonesIntoResume(
  draft: ResumeDraft,
  twin: CareerDigitalTwin
): { updatedDraft: ResumeDraft; newlySyncedCount: number } {
  const freshVerified = extractCompletedMilestoneEntries(twin);
  const existingMilestoneIds = new Set(
    draft.projectsAndProof
      .map((p) => p.sourceMilestoneId)
      .filter((id): id is string => Boolean(id))
  );

  const additions = freshVerified.filter(
    (entry) =>
      entry.sourceMilestoneId && !existingMilestoneIds.has(entry.sourceMilestoneId)
  );

  // Remove the generic starter placeholder if at least one real verified milestone now exists
  const filteredExisting =
    additions.length > 0
      ? draft.projectsAndProof.filter((p) => p.id !== "res-starter-1")
      : draft.projectsAndProof;

  const merged = [...additions, ...filteredExisting].slice(0, 10);

  return {
    updatedDraft: {
      ...draft,
      projectsAndProof: merged,
      updatedAt: new Date().toISOString()
    },
    newlySyncedCount: additions.length
  };
}

/**
 * Extracts active in-progress/available roadmap coursework honestly so unfinished
 * work is clearly separated from completed achievements.
 */
export function getActiveRoadmapCoursework(twin: CareerDigitalTwin): string[] {
  if (!twin.activeRoadmap) return [];
  const items: string[] = [];
  for (const phase of twin.activeRoadmap.phases) {
    for (const ms of phase.milestones) {
      if (ms.status === "in_progress" || ms.status === "available") {
        items.push(`${ms.title} (${phase.title.split(":")[0]})`);
      }
    }
  }
  return items.slice(0, 4);
}

/**
 * Deterministically scores ATS & scholarship readiness against a selected
 * Opportunity Radar listing or the student's active career pathway.
 */
export function evaluateResumeReadiness(
  draft: ResumeDraft,
  twin: CareerDigitalTwin
): ResumeReadinessReport {
  const targetOpp = draft.targetOpportunityId
    ? CURATED_OPPORTUNITIES.find((o) => o.id === draft.targetOpportunityId) ?? null
    : null;
  const selectedRec =
    twin.recommendations.find((r) => r.id === twin.selectedCareerId) ??
    twin.recommendations[0] ??
    null;

  const targetKeywords = targetOpp
    ? targetOpp.relevantSkills
    : selectedRec
    ? [...selectedRec.prerequisites.slice(0, 2), ...selectedRec.potentialSkillGaps.slice(0, 3)]
    : twin.assessment.subjectsStudied.slice(0, 4);

  const targetLabel = targetOpp
    ? `Opportunity: ${targetOpp.title}`
    : selectedRec
    ? `Pathway: ${selectedRec.careerName}`
    : "General Academic & Skill Profile";

  const resumeCorpus = [
    draft.headline,
    draft.summary,
    ...twin.demonstratedCompetencies.map((c) => c.skill),
    ...twin.assessment.existingSkills.map((s) => s.name),
    ...twin.assessment.subjectsStudied,
    ...draft.projectsAndProof.flatMap((p) => [p.title, p.subtitle, ...p.bullets]),
    ...draft.achievements
  ]
    .join(" ")
    .toLowerCase();

  const matchedKeywords: string[] = [];
  const missingKeywords: string[] = [];

  for (const kw of targetKeywords) {
    const cleanKw = kw.trim();
    if (!cleanKw) continue;
    const tokens = cleanKw
      .toLowerCase()
      .split(/[\s,/()-]+/)
      .filter((w) => w.length >= 3);
    const hit =
      resumeCorpus.includes(cleanKw.toLowerCase()) ||
      (tokens.length > 0 && tokens.some((tk) => resumeCorpus.includes(tk)));
    if (hit) {
      matchedKeywords.push(cleanKw);
    } else {
      missingKeywords.push(cleanKw);
    }
  }

  const verifiedMilestonesCount = draft.projectsAndProof.filter(
    (p) => p.isVerifiedFromTwin
  ).length;

  const hasValidLinks =
    (!draft.portfolioOrGithubUrl || isSafeExternalUrl(draft.portfolioOrGithubUrl)) &&
    (!draft.linkedinUrl || isSafeExternalUrl(draft.linkedinUrl));

  const checks = [
    {
      id: "summary",
      label: "Tailored summary & clear headline (30+ chars)",
      passed: draft.summary.trim().length >= 30 && draft.headline.trim().length >= 6,
      tip: "Include your educational stage, focus domain, and concrete skills."
    },
    {
      id: "education",
      label: "At least 1 structured Education entry",
      passed: draft.educationEntries.length >= 1,
      tip: "Add your school/college, board or degree, and current year."
    },
    {
      id: "proof",
      label: "Concrete Project / Exploration Proof-of-Work bullets",
      passed:
        draft.projectsAndProof.length >= 1 &&
        draft.projectsAndProof.some((p) => p.bullets.length >= 2),
      tip: "Include at least 2 action-oriented bullets describing what you built or analysed."
    },
    {
      id: "verified_competency",
      label: "Milestone-Verified Proof from Roadmap",
      passed: verifiedMilestonesCount >= 1 || twin.demonstratedCompetencies.length >= 1,
      tip: "Complete Milestone 1 in your Roadmap and click 'Sync Roadmap Milestones' to add verified evidence."
    },
    {
      id: "links_safe",
      label: "External portfolio/profile URLs use safe HTTPS",
      passed: hasValidLinks,
      tip: "Ensure optional GitHub/Portfolio/LinkedIn links start with https://"
    }
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const kwRatio =
    targetKeywords.length > 0 ? matchedKeywords.length / targetKeywords.length : 1;
  const completenessScorePercent = Math.round(
    (passedCount / checks.length) * 70 + kwRatio * 30
  );

  return {
    targetLabel,
    matchedKeywords,
    missingKeywords,
    verifiedMilestonesCount,
    completenessScorePercent,
    completenessChecks: checks
  };
}

/**
 * Generates clean Markdown (`.md`) resume export.
 */
export function formatResumeAsMarkdown(
  draft: ResumeDraft,
  twin: CareerDigitalTwin
): string {
  const contactParts = [
    draft.location,
    draft.email,
    draft.portfolioOrGithubUrl && isSafeExternalUrl(draft.portfolioOrGithubUrl)
      ? draft.portfolioOrGithubUrl
      : "",
    draft.linkedinUrl && isSafeExternalUrl(draft.linkedinUrl)
      ? draft.linkedinUrl
      : ""
  ].filter(Boolean);

  const lines: string[] = [
    `# ${draft.fullName}`,
    `**${draft.headline}**`,
    contactParts.length > 0 ? contactParts.join(" · ") : "",
    "",
    "## Profile Summary",
    draft.summary,
    ""
  ];

  const verifiedSkills = twin.demonstratedCompetencies.map((c) => c.skill);
  const reportedSkills = twin.assessment.existingSkills.map(
    (s) => `${s.name} (${s.confidence})`
  );

  lines.push("## Skills & Competencies");
  if (verifiedSkills.length > 0) {
    lines.push(
      `- **Milestone-Demonstrated (Forge Verified):** ${verifiedSkills.join(", ")}`
    );
  }
  if (reportedSkills.length > 0) {
    lines.push(`- **Foundational & Self-Reported:** ${reportedSkills.join(", ")}`);
  }
  if (twin.assessment.subjectsStudied.length > 0) {
    lines.push(
      `- **Core Subjects:** ${twin.assessment.subjectsStudied.join(", ")}`
    );
  }
  lines.push("");

  if (draft.educationEntries.length > 0) {
    lines.push("## Education");
    for (const edu of draft.educationEntries) {
      lines.push(
        `### ${edu.institution} (${edu.year})`,
        `${edu.credential}${edu.scoreNote ? ` · ${edu.scoreNote}` : ""}`,
        ""
      );
    }
  }

  if (draft.projectsAndProof.length > 0) {
    lines.push(
      draft.templateMode === "academic_scholarship_cv"
        ? "## Academic Projects & Exploration Proof-of-Work"
        : "## Projects & Verified Proof-of-Work"
    );
    for (const proj of draft.projectsAndProof) {
      const headerRight = [proj.subtitle, proj.period].filter(Boolean).join(" | ");
      lines.push(`### ${proj.title}${headerRight ? ` — *${headerRight}*` : ""}`);
      if (proj.linkUrl && isSafeExternalUrl(proj.linkUrl)) {
        lines.push(`Link: ${proj.linkUrl}`);
      }
      for (const b of proj.bullets) {
        lines.push(`- ${b}`);
      }
      lines.push("");
    }
  }

  const activeCoursework = draft.includeInProgressRoadmap
    ? getActiveRoadmapCoursework(twin)
    : [];
  if (activeCoursework.length > 0) {
    lines.push("## Active Coursework & Milestones in Progress");
    for (const item of activeCoursework) {
      lines.push(`- ${item}`);
    }
    lines.push("");
  }

  if (draft.achievements.length > 0) {
    lines.push("## Highlights & Strengths");
    for (const ach of draft.achievements) {
      lines.push(`- ${ach}`);
    }
    lines.push("");
  }

  return lines.filter((l, i, arr) => !(l === "" && arr[i - 1] === "")).join("\n");
}

/**
 * Generates strict ATS-compatible Plain Text (`.txt`) resume export.
 */
export function formatResumeAsPlainText(
  draft: ResumeDraft,
  twin: CareerDigitalTwin
): string {
  return formatResumeAsMarkdown(draft, twin)
    .replace(/^# (.*)$/gm, (_, t) => String(t).toUpperCase())
    .replace(/^## (.*)$/gm, (_, t) => `\n${String(t).toUpperCase()}\n${"-".repeat(String(t).length)}`)
    .replace(/^### (.*)$/gm, "$1")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/\*(.*?)\*/g, "$1");
}
