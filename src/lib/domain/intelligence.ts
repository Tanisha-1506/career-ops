import {
  AssessmentData,
  CareerDigitalTwin,
  CareerRecommendation,
  CareerRoadmap,
  MentorResponseAI,
  OpportunityItem,
  RoadmapRevisionProposal
} from "@/types/forge";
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
    analystSummary: `Evaluated ${STAGE_LABELS[stage]} context (${assessment.weeklyHoursAvailable}h/wk, budget: ${assessment.learningBudget.replace(/_/g, " ")}) against Forge Verified Knowledge Base (${VERIFIED_KNOWLEDGE_RECORDS.length} primary-source pathways).`
  };
}

type DomainBlueprint = {
  setupFocus: string;
  methodFocus: string;
  appliedLabTitle: string;
  appliedLabTask: string;
  verificationTitle: string;
  verificationTask: string;
  capstoneTitle: string;
  capstoneArtifact: string;
  transitionFocus: string;
};

const DOMAIN_ROADMAP_BLUEPRINTS: Record<CareerRoadmap["domain"], DomainBlueprint> = {
  technology: {
    setupFocus: "Programming Environment, Git & Core CS Foundations",
    methodFocus: "Data Structures, SQL & API Problem Solving",
    appliedLabTitle: "Applied Service / Data Pipeline Implementation",
    appliedLabTask: "Build a modular data or API service solving a real public dataset problem",
    verificationTitle: "Automated Testing, Security & Edge-Case Verification",
    verificationTask: "Write deterministic unit/integration tests and input validation guards",
    capstoneTitle: "End-to-End Deployed Software / AI System Capstone",
    capstoneArtifact: "Public Git repository with architecture docs, tests, and reproducible README",
    transitionFocus: "Open-Source (GSoC), Hackathon (SIH) & Technical Interview Readiness"
  },
  engineering: {
    setupFocus: "Engineering Mathematics, CAD/Simulation & Physical Principles",
    methodFocus: "Systems Modelling, Measurement & Design Constraints",
    appliedLabTitle: "Subsystem Calculation & Simulation Prototype",
    appliedLabTask: "Model a realistic mechanical, electrical, civil, or embedded subsystem with tolerances",
    verificationTitle: "Safety Margins, Failure-Mode & Standards Check",
    verificationTask: "Verify boundary conditions, efficiency losses, and Indian/ISO standard compliance",
    capstoneTitle: "Documented Engineering Design & Prototype Dossier",
    capstoneArtifact: "Technical design report with schematics, bill of materials, and test calculations",
    transitionFocus: "AICTE Internships, Core R&D Labs & Technical Competition Readiness"
  },
  healthcare_medicine: {
    setupFocus: "Human Biology, Clinical Terminology & Scientific Reading",
    methodFocus: "Biostatistics, Research Ethics & Evidence Appraisal",
    appliedLabTitle: "Public Health / Clinical Case Literature Synthesis",
    appliedLabTask: "Analyse an open ICMR / WHO epidemiological or clinical case dataset",
    verificationTitle: "Bioethics, Patient Empathy & Protocol Verification",
    verificationTask: "Audit study limitations, sample bias, and ethical consent safeguards",
    capstoneTitle: "Evidence-Based Health / Allied-Science Review Brief",
    capstoneArtifact: "Structured clinical/public-health literature brief reviewed against NMC/ICMR guidelines",
    transitionFocus: "Medical / Allied-Health Entrance, ICMR Fellowships & Lab Readiness"
  },
  commerce_finance: {
    setupFocus: "Accounting Principles, Financial Statements & Macro Basics",
    methodFocus: "Spreadsheet Financial Modelling & Ratio Diagnostics",
    appliedLabTitle: "Listed-Company Annual Report & Cash-Flow Analysis",
    appliedLabTask: "Build a 3-statement diagnostic model from public SEBI/BSE annual filings",
    verificationTitle: "Risk Sensitivity, Audit Checks & Tax/Regulatory Compliance",
    verificationTask: "Stress-test downside revenue/margin assumptions and verify accounting notes",
    capstoneTitle: "Institutional-Style Equity / Credit / Audit Case Memo",
    capstoneArtifact: "10-page balanced financial analysis memo with explicit valuation risks",
    transitionFocus: "ICAI / CFA / B.Com FinTech Internships & Finance Case Competitions"
  },
  business_management: {
    setupFocus: "Market Structure, Unit Economics & Structured Communication",
    methodFocus: "Customer Discovery, Operations Metrics & Funnel Analysis",
    appliedLabTitle: "Operations & Go-To-Market Diagnostic Teardown",
    appliedLabTask: "Map supply-chain or product bottlenecks for a real Indian enterprise or MSME",
    verificationTitle: "Unit-Economics Stress Test & Stakeholder Trade-Off Audit",
    verificationTask: "Quantify CAC/retention or cost-saving assumptions under conservative scenarios",
    capstoneTitle: "Actionable Business Strategy & Execution Playbook",
    capstoneArtifact: "Executive strategy deck + quantitative spreadsheet model with clear KPIs",
    transitionFocus: "Management Case Challenges, Operations Internships & Product Roles"
  },
  law_policy: {
    setupFocus: "Constitutional Principles, Statutory Reading & Civic Frameworks",
    methodFocus: "IRAC Case Briefing, Precedent Synthesis & Policy Metrics",
    appliedLabTitle: "Statutory & Judicial Precedent Comparative Analysis",
    appliedLabTask: "Draft structured case briefs and map regulatory impacts on citizens or industry",
    verificationTitle: "Counter-Argument, Administrative Feasibility & Rights Audit",
    verificationTask: "Evaluate constitutional boundaries, enforcement costs, and unintended consequences",
    capstoneTitle: "Published Legal Research Note / Public Policy Brief",
    capstoneArtifact: " Cited policy memorandum or moot-style written submission using primary sources",
    transitionFocus: "Law Chambers, NITI/RBI Policy Internships & Moot/Essay Fellowships"
  },
  science_research: {
    setupFocus: "Core Scientific Theory, Mathematical Methods & Lab Notebook Habits",
    methodFocus: "Experimental Design, Reproducible Data Analysis & Plotting",
    appliedLabTitle: "Open-Data Computational or Experimental Investigation",
    appliedLabTask: "Reproduce a foundational physics, chemistry, biology, or climate analysis",
    verificationTitle: "Error Propagation, Null-Hypothesis & Reproducibility Check",
    verificationTask: "Quantify measurement uncertainty, controls, and statistical significance",
    capstoneTitle: "Preprint-Style Scientific Investigation Report",
    capstoneArtifact: "Reproducible research report + data/code notebook ready for faculty feedback",
    transitionFocus: "DST INSPIRE, IISER/IASc Summer Research Fellowships & Science Camps"
  },
  design_creative: {
    setupFocus: "Visual Hierarchy, Typography, Colour & Observational Sketching",
    methodFocus: "User Research, Wireframing & Information Architecture",
    appliedLabTitle: "Real-World Accessibility & Usability Redesign Lab",
    appliedLabTask: "Redesign a confusing everyday public/student workflow from user interviews",
    verificationTitle: "WCAG Contrast, Mobile Ergonomics & Critique Iteration",
    verificationTask: "Test interactive flows with 3 peers and resolve contrast/navigation friction",
    capstoneTitle: "Multi-Case Design Portfolio & Process Walkthrough",
    capstoneArtifact: "Process-first case study showing problem framing, iterations, and final system",
    transitionFocus: "UCEED / NID / D'source Challenges & Product/Communication Internships"
  },
  arts_humanities: {
    setupFocus: "Critical Reading, Historical/Social Context & Primary Archives",
    methodFocus: "Qualitative Research, Argumentation & Editorial Craft",
    appliedLabTitle: "Primary-Source Cultural, Social or Media Field Study",
    appliedLabTask: "Synthesise archival texts, oral histories, or media narratives around a local theme",
    verificationTitle: "Source Triangulation, Bias Check & Citation Rigour",
    verificationTask: "Cross-verify claims across independent primary sources and refine prose clarity",
    capstoneTitle: "Long-Form Research Essay, Documentary Script or Portfolio",
    capstoneArtifact: "Edited publication-ready essay or multimedia narrative with full bibliography",
    transitionFocus: "Editorial Fellowships, Social-Sector Research & University Scholarships"
  },
  vocational_skilled: {
    setupFocus: "NSQF Trade Fundamentals, Tools & Workplace Safety Standards",
    methodFocus: "Technical Blueprints, Diagnostics & Standard Operating Procedures",
    appliedLabTitle: "Hands-On Fault Diagnosis & Practical Trade Exercise",
    appliedLabTask: "Complete structured installation, CAD, electronics, or clinical-lab checklists",
    verificationTitle: "Quality Inspection, Calibration & Safety Compliance",
    verificationTask: "Verify output tolerances, electrical/equipment safety, and clean documentation",
    capstoneTitle: "Verified Practical Work-Order & Competency Logbook",
    capstoneArtifact: "Completed practical build/repair log aligned with Skill India NSQF level criteria",
    transitionFocus: "Skill India Certifications, NAPS Apprenticeships & Direct Trade Roles"
  }
};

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

  const bp = DOMAIN_ROADMAP_BLUEPRINTS[domain] ?? DOMAIN_ROADMAP_BLUEPRINTS.science_research;
  const coreSkills = matchedKb.coreSkills;
  const totalEstHours = isClass10 ? 38 : 68;
  const weeksNote =
    hrs === 0
      ? "Study Pause Active (0h/week) — timeline paused safely during exams/break; update weekly hours when ready."
      : `Estimated ~${Math.ceil(totalEstHours / hrs)} weeks across 4 progressive phases at ${hrs}h/week (deterministic pace estimate, not a guarantee).`;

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
            title: "Phase 1: Subject Discovery & Stream Mapping",
            order: 1,
            summary:
              "Explore real Class 11–12 subjects and daily domain concepts calmly using zero-cost official textbooks.",
            milestones: [
              {
                id: "ms-1-stream-literacy",
                title: "Subject Reality Check & Stream Comparison",
                description:
                  "Inspect official NCERT Class 11–12 chapters and map which stream combinations keep multiple strong doors open.",
                estimatedHours: 6,
                prerequisiteMilestoneIds: [],
                skillOutcomes: [
                  coreSkills[0] ?? "Stream Literacy",
                  "Structured Note-Taking"
                ],
                suggestedResources: [
                  {
                    title: `${matchedKb.title} — Official Reference`,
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
                  "Write a 1-page stream comparison sheet noting 2 subjects you enjoy, 1 open question, and pathways kept open.",
                status: "available",
                tasks: [
                  {
                    id: "task-1-1",
                    title: `Sample 2 introductory chapters in ${matchedKb.keySubjects.slice(0, 2).join(" & ")}`,
                    estimatedHours: 2.5,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-1-2",
                    title:
                      "Map subject combinations across MPC, BiPC, Commerce, Humanities/Design, and Vocational tracks",
                    estimatedHours: 2,
                    priority: "medium",
                    completed: false
                  },
                  {
                    id: "task-1-3",
                    title: "Log initial excitement vs doubts in your exploration notebook",
                    estimatedHours: 1.5,
                    priority: "medium",
                    completed: false
                  }
                ]
              },
              {
                id: "ms-2-mini-trial",
                title: `Foundational ${bp.setupFocus.split(",")[0]} Taste-Test`,
                description:
                  "Try beginner exercises to test whether day-to-day problem solving in this stream feels energising.",
                estimatedHours: 6,
                prerequisiteMilestoneIds: ["ms-1-stream-literacy"],
                skillOutcomes: [coreSkills[1] ?? "Foundational Reasoning"],
                suggestedResources: [
                  {
                    title: "Skill India Digital Free Explorer",
                    type: "course",
                    cost: "free",
                    url: "https://www.skillindiadigital.gov.in/"
                  }
                ],
                completionCriteria:
                  "Complete 3–5 beginner problems, diagrams, or case exercises without external coaching pressure.",
                status: "locked",
                tasks: [
                  {
                    id: "task-2-1",
                    title: `Complete a 3-hour beginner exercise in ${coreSkills[0] ?? "core concepts"}`,
                    estimatedHours: 3,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-2-2",
                    title: "Note which parts felt intuitive vs which needed extra foundational review",
                    estimatedHours: 3,
                    priority: "medium",
                    completed: false
                  }
                ]
              }
            ]
          },
          {
            id: "phase-2-hands-on-trials",
            title: "Phase 2: Hands-On Activity & Parallel Skill Sampling",
            order: 2,
            summary:
              "Test both practical creation and real-world observation in parallel before narrowing stream preferences.",
            milestones: [
              {
                id: "ms-3-practical-activity",
                title: `Mini Hands-On Lab: ${bp.appliedLabTitle}`,
                description:
                  "Build a small chart, model, spreadsheet, sketch, or beginner script connected to real life.",
                estimatedHours: 7,
                prerequisiteMilestoneIds: ["ms-2-mini-trial"],
                skillOutcomes: [coreSkills[2] ?? "Applied Curiosity", "Practical Inquiry"],
                suggestedResources: [],
                completionCriteria:
                  "Finish 1 small tangible mini-project using ₹0 school/home tools.",
                status: "locked",
                tasks: [
                  {
                    id: "task-3-1",
                    title: `Create a small school-level mini-artifact inspired by: ${bp.appliedLabTask}`,
                    estimatedHours: 4,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-3-2",
                    title: "Explain how your mini-project works in 5 plain-language bullet points",
                    estimatedHours: 3,
                    priority: "medium",
                    completed: false
                  }
                ]
              },
              {
                id: "ms-4-day-in-life-check",
                title: "Real-World Role & Curriculum Reality Check",
                description:
                  "Understand what college degrees, entrance paths, and real professionals actually do in this domain.",
                estimatedHours: 6,
                prerequisiteMilestoneIds: ["ms-2-mini-trial"],
                skillOutcomes: ["Career Reality Awareness", "Critical Questioning"],
                suggestedResources: [],
                completionCriteria:
                  "Compare 2 related career paths (one primary, one backup) that share the same Class 11–12 subjects.",
                status: "locked",
                tasks: [
                  {
                    id: "task-4-1",
                    title: "Map 2 distinct careers reachable from this stream so you avoid single-track lock-in",
                    estimatedHours: 3,
                    priority: "medium",
                    completed: false
                  },
                  {
                    id: "task-4-2",
                    title: "Prepare 3 specific questions to ask a school teacher, parent, or senior student",
                    estimatedHours: 3,
                    priority: "medium",
                    completed: false
                  }
                ]
              }
            ]
          },
          {
            id: "phase-3-reflection-artifact",
            title: "Phase 3: Exploration Portfolio & Adult/Mentor Review",
            order: 3,
            summary:
              "Combine your hands-on mini-lab and stream research into a clear exploration summary for feedback.",
            milestones: [
              {
                id: "ms-5-exploration-dossier",
                title: "Stream Exploration Summary & Parent/Teacher Discussion",
                description:
                  "Synthesise what you built and learned across Phase 2, then review calmly with trusted adults.",
                estimatedHours: 6,
                prerequisiteMilestoneIds: [
                  "ms-3-practical-activity",
                  "ms-4-day-in-life-check"
                ],
                skillOutcomes: ["Structured Communication", "Evidence-Based Reflection"],
                suggestedResources: [],
                completionCriteria:
                  "Hold a 20-minute review conversation with parents/teachers using your 1-page summary and mini-project.",
                status: "locked",
                tasks: [
                  {
                    id: "task-5-1",
                    title: "Compile your mini-project notes, strengths, and honest doubts into a 2-page folder",
                    estimatedHours: 3.5,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-5-2",
                    title: "Discuss stream options and workload balance with parents or a school teacher",
                    estimatedHours: 2.5,
                    priority: "high",
                    completed: false
                  }
                ]
              }
            ]
          },
          {
            id: "phase-4-readiness",
            title: "Phase 4: Board-Exam Balance & Student Opportunity Readiness",
            order: 4,
            summary:
              "Protect Class 10/12 board exam performance while bookmarking verified scholarships and science/innovation events.",
            milestones: [
              {
                id: "ms-6-next-step-plan",
                title: "Board-Safe Schedule & Scholarship/Exhibition Alignment",
                description:
                  "Finalise your exam-safe study rhythm (including 0h exam pauses when needed) and check official portals.",
                estimatedHours: 7,
                prerequisiteMilestoneIds: ["ms-5-exploration-dossier"],
                skillOutcomes: ["Goal Planning", "Self-Management"],
                suggestedResources: [
                  {
                    title: "National Scholarship Portal",
                    type: "official_portal",
                    cost: "free",
                    url: "https://scholarships.gov.in/"
                  },
                  {
                    title: "DST INSPIRE Official Portal",
                    type: "official_portal",
                    cost: "free",
                    url: "https://online-inspire.gov.in/"
                  }
                ],
                completionCriteria:
                  "Shortlist your top 2 Class 11 stream choices plus 1–2 eligible student scholarships or exhibitions.",
                status: "locked",
                tasks: [
                  {
                    id: "task-6-1",
                    title: "Check eligible school scholarships/exhibitions (INSPIRE, NCERT, NSP) in Opportunity Radar",
                    estimatedHours: 3.5,
                    priority: "medium",
                    completed: false
                  },
                  {
                    id: "task-6-2",
                    title: "Simulate board-exam pause weeks in Scenario Lab and lock a stress-free transition plan",
                    estimatedHours: 3.5,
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
            title: `Phase 1: ${bp.setupFocus}`,
            order: 1,
            summary: `Build verifiable fluency in ${coreSkills.slice(0, 2).join(" & ")} using zero-cost primary documentation and standards.`,
            milestones: [
              {
                id: "ms-1-core-setup",
                title: `${coreSkills[0] ?? "Core"} Setup & Primary Literature Fluency`,
                description: `Establish repeatable fundamentals across ${matchedKb.keySubjects.slice(0, 2).join(" and ")}.`,
                estimatedHours: 10,
                prerequisiteMilestoneIds: [],
                skillOutcomes: coreSkills.slice(0, 2),
                suggestedResources: [
                  {
                    title: `${matchedKb.title} — Official Reference`,
                    type: "official_portal",
                    cost: "free",
                    url: matchedKb.sourceUrl
                  }
                ],
                completionCriteria:
                  "Complete structured baseline setup and produce 1 verified foundational exercise log.",
                status: "available",
                tasks: [
                  {
                    id: "task-1-1",
                    title: `Configure workspace/reference toolkit and review core concepts in ${matchedKb.keySubjects[0] ?? "your domain"}`,
                    estimatedHours: 3.5,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-1-2",
                    title: `Complete structured foundational drills in ${coreSkills[0] ?? "core methodology"}`,
                    estimatedHours: 3.5,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-1-3",
                    title: "Document baseline notes and self-check rubric",
                    estimatedHours: 3,
                    priority: "medium",
                    completed: false
                  }
                ]
              },
              {
                id: "ms-2-applied-depth",
                title: bp.methodFocus,
                description:
                  "Move from passive reading to structured analytical methods, problem decomposition, and domain workflows.",
                estimatedHours: 10,
                prerequisiteMilestoneIds: ["ms-1-core-setup"],
                skillOutcomes: coreSkills.slice(1, 3),
                suggestedResources: [],
                completionCriteria:
                  "Solve 2 intermediate domain problems end-to-end with documented assumptions.",
                status: "locked",
                tasks: [
                  {
                    id: "task-2-1",
                    title: `Practice intermediate workflows in ${bp.methodFocus}`,
                    estimatedHours: 5,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-2-2",
                    title: "Benchmark your solution against an official reference example or standard",
                    estimatedHours: 5,
                    priority: "medium",
                    completed: false
                  }
                ]
              }
            ]
          },
          {
            id: "phase-2-applied-labs",
            title: "Phase 2: Applied Casework & Rigorous Verification",
            order: 2,
            summary:
              "Execute realistic domain casework while independently verifying quality, ethics, and edge cases.",
            milestones: [
              {
                id: "ms-3-domain-casework",
                title: bp.appliedLabTitle,
                description: bp.appliedLabTask,
                estimatedHours: 12,
                prerequisiteMilestoneIds: ["ms-2-applied-depth"],
                skillOutcomes: [
                  coreSkills[2] ?? "Applied Execution",
                  "Problem Structuring"
                ],
                suggestedResources: [],
                completionCriteria:
                  "Deliver 1 working analytical model, lab study, legal/policy brief, or prototype on real public inputs.",
                status: "locked",
                tasks: [
                  {
                    id: "task-3-1",
                    title: bp.appliedLabTask,
                    estimatedHours: 7,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-3-2",
                    title: "Record methodology, data/source provenance, and key findings",
                    estimatedHours: 5,
                    priority: "medium",
                    completed: false
                  }
                ]
              },
              {
                id: "ms-4-verification-rigour",
                title: bp.verificationTitle,
                description: bp.verificationTask,
                estimatedHours: 10,
                prerequisiteMilestoneIds: ["ms-2-applied-depth"],
                skillOutcomes: [
                  coreSkills[3] ?? "Quality & Ethics Verification",
                  "Critical Review"
                ],
                suggestedResources: [],
                completionCriteria:
                  "Pass an explicit edge-case, compliance, statistical, or automated test checklist.",
                status: "locked",
                tasks: [
                  {
                    id: "task-4-1",
                    title: bp.verificationTask,
                    estimatedHours: 6,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-4-2",
                    title: "Document failure modes, risks, and honest limitations",
                    estimatedHours: 4,
                    priority: "medium",
                    completed: false
                  }
                ]
              }
            ]
          },
          {
            id: "phase-3-capstone",
            title: "Phase 3: Verifiable Capstone & Proof of Work",
            order: 3,
            summary:
              "Integrate applied execution and verification rigour into an inspectable flagship artifact.",
            milestones: [
              {
                id: "ms-5-flagship-capstone",
                title: bp.capstoneTitle,
                description: `Synthesise Phase 2 work into: ${bp.capstoneArtifact}.`,
                estimatedHours: 14,
                prerequisiteMilestoneIds: [
                  "ms-3-domain-casework",
                  "ms-4-verification-rigour"
                ],
                skillOutcomes: ["Portfolio Delivery", "Domain Synthesis"],
                suggestedResources: [],
                completionCriteria: bp.capstoneArtifact,
                status: "locked",
                tasks: [
                  {
                    id: "task-5-1",
                    title: `Build and polish flagship proof-of-work: ${bp.capstoneArtifact}`,
                    estimatedHours: 9,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-5-2",
                    title: "Write a concise executive/technical walkthrough explaining decisions and trade-offs",
                    estimatedHours: 5,
                    priority: "high",
                    completed: false
                  }
                ]
              }
            ]
          },
          {
            id: "phase-4-transition",
            title: `Phase 4: ${bp.transitionFocus}`,
            order: 4,
            summary:
              "Translate demonstrated competencies into verified scholarships, internships, fellowships, or early-career roles.",
            milestones: [
              {
                id: "ms-6-opportunity-readiness",
                title: "Opportunity Alignment, Peer Review & Readiness Dossier",
                description:
                  "Map milestone-verified competencies directly to eligible listings in Opportunity Radar.",
                estimatedHours: 12,
                prerequisiteMilestoneIds: ["ms-5-flagship-capstone"],
                skillOutcomes: ["Opportunity Readiness", "Professional Communication"],
                suggestedResources: [
                  {
                    title: "National Career & Skill Portal Reference",
                    type: "official_portal",
                    cost: "free",
                    url: "https://www.skillindiadigital.gov.in/"
                  }
                ],
                completionCriteria:
                  "Complete peer/mentor critique of your capstone and prepare targeted materials for 2 verified opportunities.",
                status: "locked",
                tasks: [
                  {
                    id: "task-6-1",
                    title: `Evaluate eligibility and skill gaps for ${bp.transitionFocus} in Opportunity Radar`,
                    estimatedHours: 6,
                    priority: "high",
                    completed: false
                  },
                  {
                    id: "task-6-2",
                    title: "Incorporate mentor/peer feedback and finalise next-stage application checklist",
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
