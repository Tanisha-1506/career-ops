import {
  AssessmentData,
  CareerDigitalTwin,
  CareerRecommendation,
  CareerRoadmap,
  MentorResponseAI,
  RoadmapRevisionProposal,
  WeeklyActionPlan
} from "@/types/career-ops";
import {
  calculateRoadmapProgress,
  enforceStageFraming,
  enforceWeeklyHoursCap,
  recomputeMilestoneStatuses
} from "@/lib/domain/career-engine";

/**
 * Section 21 Required Demonstration Profile:
 * Second-year engineering student, basic Python, interested in math & tech,
 * unsure which career to pursue, 10h/week, limited budget, no portfolio.
 */
export const DEMO_STUDENT_PROFILE_ID = "demo-second-year-eng";

export function createDemoStudentTwin(): CareerDigitalTwin {
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    profileId: DEMO_STUDENT_PROFILE_ID,
    displayName: "Aarav (Demo — 2nd Yr Engineering)",
    isDemoProfile: true,
    createdAt: now,
    updatedAt: now,
    assessmentCompleted: true,
    assessment: {
      educationStage: "undergraduate",
      subjectsStudied: [
        "Engineering Mathematics",
        "Programming in Python",
        "Linear Algebra & Probability",
        "Data Structures Basics"
      ],
      interests: [
        "Mathematics",
        "Technology",
        "Analytical Problem Solving",
        "How intelligent software systems work"
      ],
      existingSkills: [
        { name: "Python", confidence: "beginner" },
        { name: "Engineering Mathematics", confidence: "intermediate" }
      ],
      strengths: [
        "Logical reasoning",
        "Consistent study habits",
        "Enjoy breaking down math problems"
      ],
      careerPreferences: [
        "Undecided between Data/AI, Backend Systems, and Quantitative Analytics",
        "High learning growth",
        "Strong practical impact"
      ],
      longTermGoals:
        "Unsure which specific career to pursue — want to move from confusion to one clear direction and build my first credible portfolio before 3rd-year internships.",
      weeklyHoursAvailable: 10,
      learningBudget: "free_only",
      location: "Hyderabad, India",
      constraints: [
        "No established professional portfolio or GitHub projects yet",
        "Limited budget — requires free learning resources and free tools",
        "Must balance 2nd-year B.Tech semester classes and lab exams"
      ],
      preferredLearningStyle: "project_based",
      followUpQA: [
        {
          question:
            "When working on a technical task, do you prefer discovering patterns in data/math or building interactive tools people use directly?",
          answer:
            "I really enjoy mathematical patterns and data logic, though I also want to ship working applications rather than purely theoretical notebooks."
        }
      ]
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
        id: `evt-demo-init-${Date.now()}`,
        timestamp: now,
        type: "demo_loaded",
        summary:
          "Loaded Demonstration Profile: 2nd-year engineering student (basic Python, math & tech interest, 10h/wk, free budget, no portfolio)."
      }
    ]
  };
}

/**
 * Synthetic profiles for multi-stage & non-CS verification (Section 20).
 */
export const SYNTHETIC_TEST_ASSESSMENTS: Record<string, AssessmentData> = {
  class10Explorer: {
    educationStage: "class_10",
    subjectsStudied: ["Mathematics", "Science", "Social Studies", "English"],
    interests: ["Biology", "Drawing & Visual Storytelling", "Environmental Science"],
    existingSkills: [{ name: "Sketching", confidence: "intermediate" }],
    strengths: ["Curiosity", "Observation", "Empathy"],
    careerPreferences: ["Undecided — exploring stream choices after Class 10"],
    longTermGoals: "undecided",
    weeklyHoursAvailable: 5,
    learningBudget: "free_only",
    location: "Hyderabad, India",
    constraints: ["Preparing for Class 10 board exams", "Needs low-stress exploration"],
    preferredLearningStyle: "video_visual",
    followUpQA: []
  },
  nonTechHealthcareCommerce: {
    educationStage: "undergraduate",
    subjectsStudied: ["Commerce", "Financial Accounting", "Economics", "Business Statistics"],
    interests: ["Public Health Economics", "Financial Markets", "Policy & Regulation"],
    existingSkills: [
      { name: "Spreadsheet Modelling", confidence: "intermediate" },
      { name: "Accounting Fundamentals", confidence: "intermediate" }
    ],
    strengths: ["Structured writing", "Numerical accuracy", "Reading financial reports"],
    careerPreferences: ["Stable analytical career", "Impact in finance or policy"],
    longTermGoals: "Work in financial analysis, economic research, or healthcare finance.",
    weeklyHoursAvailable: 8,
    learningBudget: "low_under_2000_inr",
    location: "Mumbai, India",
    constraints: ["B.Com semester schedule"],
    preferredLearningStyle: "structured_courses",
    followUpQA: []
  }
};

/**
 * Explicitly Labelled Offline Fallback Generators (`sourceMode: "offline_demo_fallback"`).
 * Used ONLY when live Gemini API credentials are unavailable AND the user explicitly opts
 * to inspect offline demonstration fixtures. Never presented as live AI.
 */
export function buildOfflineDemoRecommendations(
  assessment: AssessmentData
): { recommendations: CareerRecommendation[]; analystSummary: string } {
  const joinedContext = [
    ...assessment.subjectsStudied,
    ...assessment.interests,
    ...assessment.existingSkills.map((s) => s.name),
    assessment.longTermGoals
  ]
    .join(" ")
    .toLowerCase();

  const isCommerceOrPolicy =
    joinedContext.includes("commerce") ||
    joinedContext.includes("account") ||
    joinedContext.includes("econom") ||
    joinedContext.includes("law");

  const isBioOrHealth =
    joinedContext.includes("biolog") ||
    joinedContext.includes("health") ||
    joinedContext.includes("medic");

  let rawRecs: CareerRecommendation[];

  if (isCommerceOrPolicy) {
    rawRecs = [
      {
        id: "rec-fin-analyst",
        careerName: "Financial & Economic Research Analyst",
        domain: "commerce_finance",
        conciseDescription:
          "Evaluate financial statements, macroeconomic indicators, and sector data to guide investment, corporate strategy, or public policy decisions.",
        isExploratoryFraming: false,
        suitabilityIndicator: {
          band: "strong_alignment",
          disclaimer:
            "Heuristic guidance only (Offline Demo Fixture) — based on your stated commerce, economics, and numerical strengths.",
          contributingFactors: [
            "Direct foundation in Accounting, Economics, and Business Statistics",
            "Matches preference for structured analytical work",
            "Accessible entry portfolio via public company/policy briefs using free data"
          ]
        },
        reasonsForSuitability: [
          "Builds directly on your existing spreadsheet and accounting literacy",
          "Strong fit for 8h/week steady case-study building"
        ],
        relevantInterestsAndStrengths: ["Financial Markets", "Numerical accuracy", "Structured writing"],
        prerequisites: ["Financial statement literacy", "Descriptive statistics", "Clear memo writing"],
        potentialSkillGaps: ["Valuation modelling", "Automated data cleaning (SQL/Python or PowerQuery)", "Published research memos"],
        challengesAndTradeOffs: ["Competitive entry-level analyst roles require demonstrable valuation or policy writing samples"],
        alternativePathways: ["Corporate FP&A Analyst", "Public Policy & Regulatory Economist", "Actuarial Analyst"],
        importantUncertainty: "Whether you prefer corporate/market finance versus public-sector economic policy.",
        suggestedExplorationActivity: "Download one listed Indian company's annual report and write a 1-page unit-economics breakdown.",
        status: "suggested",
        sourceMode: "offline_demo_fallback"
      },
      {
        id: "rec-health-policy",
        careerName: "Healthcare Operations & Policy Analyst",
        domain: "business_management",
        conciseDescription:
          "Bridge economics, hospital/public-health operations, and policy evaluation to improve healthcare affordability and delivery.",
        isExploratoryFraming: false,
        suitabilityIndicator: {
          band: "promising_fit",
          disclaimer:
            "Heuristic guidance only (Offline Demo Fixture) — reflects intersection of economics and public-health interest.",
          contributingFactors: [
            "Combines quantitative economics with healthcare impact",
            "Growing demand across health-tech, insurance, and think tanks"
          ]
        },
        reasonsForSuitability: ["Aligns with your interest in public health economics and policy regulation"],
        relevantInterestsAndStrengths: ["Public Health Economics", "Policy & Regulation"],
        prerequisites: ["Basic microeconomics", "Data interpretation"],
        potentialSkillGaps: ["Health systems terminology", "Program evaluation basics"],
        challengesAndTradeOffs: ["Research roles may favour postgraduate specialisation over time"],
        alternativePathways: ["Health Insurance Risk Analyst", "Development Sector Consultant"],
        importantUncertainty: "Comfort working with messy public-sector survey datasets (e.g., NFHS).",
        suggestedExplorationActivity: "Review a NITI Aayog health index report and summarise 3 measurable state-level trends.",
        status: "suggested",
        sourceMode: "offline_demo_fallback"
      },
      {
        id: "rec-corp-compliance",
        careerName: "Regulatory & Corporate Governance Specialist",
        domain: "law_policy",
        conciseDescription:
          "Navigate financial regulations, compliance frameworks, and corporate governance standards for institutions and fintechs.",
        isExploratoryFraming: false,
        suitabilityIndicator: {
          band: "worth_exploring",
          disclaimer: "Heuristic guidance only (Offline Demo Fixture).",
          contributingFactors: ["Strong match for structured reading and regulatory curiosity"]
        },
        reasonsForSuitability: ["Rewards structured reading, precision, and commerce background"],
        relevantInterestsAndStrengths: ["Policy & Regulation", "Structured writing"],
        prerequisites: ["Commercial law basics", "Accounting fundamentals"],
        potentialSkillGaps: ["SEBI/RBI regulatory frameworks", "Compliance audit workflows"],
        challengesAndTradeOffs: ["Requires comfort with dense statutory documentation"],
        alternativePathways: ["Company Secretary (CS) Track", "ESG Reporting Analyst"],
        importantUncertainty: "Whether you enjoy legal-regulatory interpretation over quantitative modelling.",
        suggestedExplorationActivity: "Read one recent RBI fintech circular and outline how it affects a digital payments user.",
        status: "suggested",
        sourceMode: "offline_demo_fallback"
      }
    ];
  } else if (isBioOrHealth && assessment.educationStage === "class_10") {
    rawRecs = [
      {
        id: "rec-bio-sci-exp",
        careerName: "Life Sciences & Biomedical Research Exploration",
        domain: "science_research",
        conciseDescription:
          "Explore how biology, chemistry, and scientific observation combine in genetics, environmental science, and healthcare discovery.",
        isExploratoryFraming: true,
        suitabilityIndicator: {
          band: "promising_fit",
          disclaimer:
            "Heuristic guidance only (Offline Demo Fixture) — exploratory stream signal for Class 10, not a permanent career lock-in.",
          contributingFactors: ["Stated interest in Biology and Environmental Science", "Strong observation habits"]
        },
        reasonsForSuitability: ["Keeps multiple science & interdisciplinary options open for Class 11–12"],
        relevantInterestsAndStrengths: ["Biology", "Environmental Science", "Observation"],
        prerequisites: ["Class 10 Science & Mathematics foundation"],
        potentialSkillGaps: ["Hands-on lab documentation", "Quantitative data recording"],
        challengesAndTradeOffs: ["Research careers involve multi-year higher education; explore before committing"],
        alternativePathways: ["Biotechnology", "Public Health", "Environmental Conservation"],
        importantUncertainty: "How much you enjoy Class 11–12 depth in Chemistry and Biology.",
        suggestedExplorationActivity: "Document local plant/biodiversity observations for 1 week in a structured science journal.",
        status: "suggested",
        sourceMode: "offline_demo_fallback"
      },
      {
        id: "rec-sci-comm-design",
        careerName: "Interaction & Scientific Communication Design",
        domain: "design_creative",
        conciseDescription:
          "Combine visual storytelling, sketching, and science curiosity to make complex educational, medical, or digital tools intuitive.",
        isExploratoryFraming: true,
        suitabilityIndicator: {
          band: "strong_alignment",
          disclaimer: "Heuristic guidance only (Offline Demo Fixture) — exploratory Class 10 pathway.",
          contributingFactors: ["Bridges sketching skill with science curiosity", "Low-pressure creative exploration"]
        },
        reasonsForSuitability: ["Connects your sketching ability directly with science and empathy"],
        relevantInterestsAndStrengths: ["Drawing & Visual Storytelling", "Empathy", "Biology"],
        prerequisites: ["Visual observation", "Basic digital/paper prototyping"],
        potentialSkillGaps: ["Design thinking process", "User feedback testing"],
        challengesAndTradeOffs: ["Portfolio quality matters more than memorised exams"],
        alternativePathways: ["Product/UX Design", "Medical Illustration", "Architecture"],
        importantUncertainty: "Whether you prefer art-led storytelling or engineering-led product design.",
        suggestedExplorationActivity: "Redraw one confusing textbook diagram so a younger student can understand it in 60 seconds.",
        status: "suggested",
        sourceMode: "offline_demo_fallback"
      },
      {
        id: "rec-health-allied",
        careerName: "Healthcare & Allied Clinical Pathways",
        domain: "healthcare_medicine",
        conciseDescription:
          "Explore patient-facing and diagnostic healthcare fields ranging from medicine to physiotherapy, diagnostics, and health informatics.",
        isExploratoryFraming: true,
        suitabilityIndicator: {
          band: "worth_exploring",
          disclaimer: "Heuristic guidance only (Offline Demo Fixture) — Class 10 stream exploration.",
          contributingFactors: ["Combines biology interest and empathy"]
        },
        reasonsForSuitability: ["Helps evaluate PCB vs PCMB subject choices calmly"],
        relevantInterestsAndStrengths: ["Biology", "Empathy"],
        prerequisites: ["Physics, Chemistry, Biology in Intermediate"],
        potentialSkillGaps: ["Understanding day-to-day clinical realities beyond entrance exams"],
        challengesAndTradeOffs: ["High entrance competition; allied health careers offer strong alternatives"],
        alternativePathways: ["Clinical Psychology", "Biomedical Engineering", "Pharmacy"],
        importantUncertainty: "Comfort with clinical environments and intensive exam preparation.",
        suggestedExplorationActivity: "Interview one healthcare professional (doctor, lab technologist, or pharmacist) about their typical day.",
        status: "suggested",
        sourceMode: "offline_demo_fallback"
      }
    ];
  } else {
    rawRecs = [
      {
        id: "rec-applied-ai-data-eng",
        careerName: "Applied AI & Data Systems Engineer",
        domain: "technology",
        conciseDescription:
          "Build production software systems powered by machine learning, data pipelines, and mathematical modelling — turning raw data and LLM/ML capabilities into reliable tools.",
        isExploratoryFraming: false,
        suitabilityIndicator: {
          band: "strong_alignment",
          disclaimer:
            "Heuristic guidance only (Offline Demo Fixture) — derived from your Python basics, Engineering Mathematics strength, and 10h/week project-based preference.",
          contributingFactors: [
            "Combines your enjoyment of mathematical patterns with shipping real applications",
            "Builds naturally on beginner Python without requiring paid courses",
            "Realistic portfolio milestones achievable at 10 hours/week before 3rd-year internships"
          ]
        },
        reasonsForSuitability: [
          "Directly bridges your Mathematics strength and beginner Python skills",
          "Avoids pure PhD-only theory while using genuine quantitative reasoning",
          "Entire toolchain (Python, SQL, FastAPI, Git, Kaggle) is 100% free and open-source"
        ],
        relevantInterestsAndStrengths: [
          "Mathematics",
          "Technology",
          "Logical reasoning",
          "Python basics"
        ],
        prerequisites: [
          "Intermediate Python & Git",
          "Linear algebra, probability, and descriptive statistics",
          "SQL and REST API fundamentals"
        ],
        potentialSkillGaps: [
          "Software engineering structure (Git, testing, APIs)",
          "Data wrangling with Pandas/SQL",
          "Zero public GitHub projects or deployed demos currently"
        ],
        challengesAndTradeOffs: [
          "Many students stop at toy notebooks; standing out requires clean engineering, evaluation metrics, and deployed end-to-end projects",
          "Requires steady weekly consistency rather than last-minute cramming"
        ],
        alternativePathways: [
          "Machine Learning Engineer",
          "Data Scientist",
          "Backend Software Engineer"
        ],
        importantUncertainty:
          "Whether you end up preferring statistical modelling/experimentation or scalable backend data infrastructure once you build your first project.",
        suggestedExplorationActivity:
          "Build a 4-hour Python CLI + SQLite script that analyses a real public dataset and outputs validated insights on GitHub.",
        status: "suggested",
        sourceMode: "offline_demo_fallback"
      },
      {
        id: "rec-backend-systems",
        careerName: "Backend & Distributed Systems Engineer",
        domain: "engineering",
        conciseDescription:
          "Design and build reliable APIs, databases, authentication, and core business logic that power scalable web and mobile products.",
        isExploratoryFraming: false,
        suitabilityIndicator: {
          band: "promising_fit",
          disclaimer:
            "Heuristic guidance only (Offline Demo Fixture) — reflects logical problem solving and engineering curriculum alignment.",
          contributingFactors: [
            "Strong B.Tech curriculum synergy (DSA, OS, DBMS, Networks)",
            "Broadest campus & off-campus internship demand in India",
            "100% learnable with free documentation and local tooling"
          ]
        },
        reasonsForSuitability: [
          "Strongest overlap with core undergraduate computer/engineering coursework",
          "Clear, deterministic engineering feedback loops"
        ],
        relevantInterestsAndStrengths: ["Analytical Problem Solving", "Technology", "Consistent study habits"],
        prerequisites: ["Data structures & algorithms", "Relational databases (PostgreSQL/SQLite)", "HTTP & API design"],
        potentialSkillGaps: ["Version control (Git)", "Database schema design", "Automated unit testing"],
        challengesAndTradeOffs: [
          "Uses less continuous mathematics/statistics day-to-day than data/AI roles",
          "High applicant volume requires strong fundamentals and clean deployed services"
        ],
        alternativePathways: ["Full-Stack Product Engineer", "Cloud / Platform Engineer", "Security Engineer"],
        importantUncertainty: "Whether building APIs feels sufficiently mathematical for your long-term interest.",
        suggestedExplorationActivity:
          "Build and test a small REST API in Python (FastAPI) with SQLite persistence and input validation.",
        status: "suggested",
        sourceMode: "offline_demo_fallback"
      },
      {
        id: "rec-quant-decision-science",
        careerName: "Quantitative & Decision Science Analyst",
        domain: "commerce_finance",
        conciseDescription:
          "Apply probability, statistics, optimisation, and Python to solve pricing, risk, supply-chain, and product experimentation problems.",
        isExploratoryFraming: false,
        suitabilityIndicator: {
          band: "promising_fit",
          disclaimer:
            "Heuristic guidance only (Offline Demo Fixture) — highlights strong math + Python analytical transferability.",
          contributingFactors: [
            "Heavy emphasis on probability, statistics, and structured reasoning",
            "Differentiates engineering students who communicate business/risk trade-offs clearly"
          ]
        },
        reasonsForSuitability: [
          "Maximises your interest in Engineering Mathematics and probability",
          "Applicable across fintech, e-commerce, logistics, and finance"
        ],
        relevantInterestsAndStrengths: ["Mathematics", "Linear Algebra & Probability", "Logical reasoning"],
        prerequisites: ["Probability & hypothesis testing", "SQL & Python data analysis", "Clear analytical communication"],
        potentialSkillGaps: ["SQL window functions", "A/B experimentation design", "Domain case studies"],
        challengesAndTradeOffs: [
          "Fewer pure 'quant' roles than general software roles; requires sharp statistical rigour"
        ],
        alternativePathways: ["Product Data Scientist", "Actuarial / Risk Analyst", "Operations Research Engineer"],
        importantUncertainty: "Interest in business/financial domain metrics alongside pure math.",
        suggestedExplorationActivity:
          "Simulate a Monte Carlo probability problem in Python and write a short visual explanation of the risk trade-offs.",
        status: "suggested",
        sourceMode: "offline_demo_fallback"
      }
    ];
  }

  return {
    recommendations: enforceStageFraming(rawRecs, assessment.educationStage),
    analystSummary:
      "[Offline Demonstration Mode] Generated structured pathways from your profile context. Configure GEMINI_API_KEY in .env.local to run live Gemini reasoning."
  };
}

export function buildOfflineDemoRoadmap(
  careerGoal: string,
  assessment: AssessmentData,
  domain: CareerRoadmap["domain"] = "technology"
): CareerRoadmap {
  const hrs = assessment.weeklyHoursAvailable;
  const raw: CareerRoadmap = {
    id: `roadmap-demo-${Date.now()}`,
    version: 1,
    versionLabel: "v1.0",
    createdAt: new Date().toISOString(),
    careerGoal,
    domain,
    weeklyHoursTarget: hrs,
    estimatedTotalWeeksNote: `Estimated ~${Math.ceil(48 / Math.max(1, hrs))}–${Math.ceil(60 / Math.max(1, hrs))} weeks at ${hrs}h/week (non-guaranteed pace guide; adapts around semester exams).`,
    sourceMode: "offline_demo_fallback",
    phases: [
      {
        id: "phase-1-foundations",
        title: "Phase 1: Engineering & Analytical Foundations",
        order: 1,
        summary: "Turn beginner scripting into reproducible, version-controlled Python & data foundations using free tools.",
        milestones: [
          {
            id: "ms-1-python-git",
            title: "Reproducible Python & Git Workflow",
            description: "Establish clean Python project structure, Git version control, and automated unit tests.",
            estimatedHours: 10,
            prerequisiteMilestoneIds: [],
            skillOutcomes: ["Git & GitHub", "Modular Python", "Unit Testing (pytest)"],
            suggestedResources: [
              { title: "Official Python 3 Tutorial", type: "documentation", cost: "free", url: "https://docs.python.org/3/tutorial/" },
              { title: "Pro Git Book (Official)", type: "book", cost: "free", url: "https://git-scm.com/book/en/v2" }
            ],
            completionCriteria: "Publish 1 clean Python repository on GitHub with README, type hints, and 5 passing pytest unit tests.",
            status: "available",
            tasks: [
              { id: "task-1-1", title: "Set up Git, SSH/HTTPS auth, and create your public engineering portfolio repo", estimatedHours: 2, completed: false },
              { id: "task-1-2", title: "Refactor basic Python scripts into typed modules with virtual environment setup", estimatedHours: 4, completed: false },
              { id: "task-1-3", title: "Write 5 pytest unit tests covering edge cases and push verified code", estimatedHours: 4, completed: false }
            ]
          },
          {
            id: "ms-2-sql-data-math",
            title: "Applied SQL, Pandas & Statistical Diagnostics",
            description: "Query relational datasets and apply probability/statistics to messy real-world data.",
            estimatedHours: 14,
            prerequisiteMilestoneIds: ["ms-1-python-git"],
            skillOutcomes: ["SQL Joins & Aggregations", "Pandas Data Wrangling", "Exploratory Data Analysis"],
            suggestedResources: [
              { title: "SQLite Official Documentation", type: "documentation", cost: "free", url: "https://www.sqlite.org/docs.html" },
              { title: "Pandas User Guide — 10 Minutes to Pandas", type: "documentation", cost: "free", url: "https://pandas.pydata.org/docs/user_guide/10min.html" }
            ],
            completionCriteria: "Complete an end-to-end SQL + Pandas analysis of an open public dataset with documented statistical checks.",
            status: "locked",
            tasks: [
              { id: "task-2-1", title: "Design a normalised SQLite schema and write 8 analytical SQL queries (joins, group by, window basics)", estimatedHours: 5, completed: false },
              { id: "task-2-2", title: "Clean missing/outlier records in Pandas and validate distributions using summary statistics", estimatedHours: 5, completed: false },
              { id: "task-2-3", title: "Publish reproducible findings markdown report with limitations noted", estimatedHours: 4, completed: false }
            ]
          }
        ]
      },
      {
        id: "phase-2-applied-systems",
        title: "Phase 2: End-to-End Applied System & Evaluation",
        order: 2,
        summary: "Move beyond isolated notebooks by shipping a tested, API-backed analytical/ML service.",
        milestones: [
          {
            id: "ms-3-model-api",
            title: "Baseline Predictive Model & FastAPI Service",
            description: "Train an interpretable baseline model, evaluate error trade-offs, and serve validated predictions behind an HTTP API.",
            estimatedHours: 16,
            prerequisiteMilestoneIds: ["ms-2-sql-data-math"],
            skillOutcomes: ["scikit-learn Baseline Modelling", "Model Evaluation Metrics", "FastAPI & Schema Validation"],
            suggestedResources: [
              { title: "scikit-learn Official Getting Started Guide", type: "documentation", cost: "free", url: "https://scikit-learn.org/stable/getting_started.html" },
              { title: "FastAPI Official Tutorial", type: "documentation", cost: "free", url: "https://fastapi.tiangolo.com/tutorial/" }
            ],
            completionCriteria: "Working FastAPI service wrapping a cross-validated baseline model with documented precision/recall or error bounds.",
            status: "locked",
            tasks: [
              { id: "task-3-1", title: "Build train/validation split and compare a simple linear/tree baseline against a naive benchmark", estimatedHours: 6, completed: false },
              { id: "task-3-2", title: "Wrap inference in a FastAPI endpoint with strict input validation and error handling", estimatedHours: 5, completed: false },
              { id: "task-3-3", title: "Document failure modes, latency, and ethical/data limitations in README", estimatedHours: 5, completed: false }
            ]
          }
        ]
      },
      {
        id: "phase-3-portfolio-readiness",
        title: "Phase 3: Capstone Portfolio & Opportunity Readiness",
        order: 3,
        summary: "Consolidate work into a credible public engineering capstone ready for hackathons, GSoC, or internships.",
        milestones: [
          {
            id: "ms-4-capstone-ship",
            title: "Public Deployed Capstone & Technical Case Study",
            description: "Ship one flagship problem-first project solving a concrete campus or civic data problem.",
            estimatedHours: 12,
            prerequisiteMilestoneIds: ["ms-3-model-api"],
            skillOutcomes: ["End-to-End System Delivery", "Technical Architecture Writing", "Internship/Hackathon Readiness"],
            suggestedResources: [
              { title: "Kaggle Open Datasets", type: "practice", cost: "free", url: "https://www.kaggle.com/datasets" }
            ],
            completionCriteria: "Live public repository + architecture walkthrough demonstrating problem, data pipeline, evaluation, and live demo.",
            status: "locked",
            tasks: [
              { id: "task-4-1", title: "Scope a concrete problem statement and assemble a verified open dataset", estimatedHours: 4, completed: false },
              { id: "task-4-2", title: "Deploy full pipeline to a free tier and record a 3-minute technical walkthrough", estimatedHours: 8, completed: false }
            ]
          }
        ]
      }
    ]
  };

  return recomputeMilestoneStatuses(raw);
}

export function buildOfflineDemoRevisionProposal(
  currentRoadmap: CareerRoadmap,
  newWeeklyHours: number,
  reason: string,
  extraPrepTasks: string[] = []
): RoadmapRevisionProposal {
  const prevMetrics = calculateRoadmapProgress(currentRoadmap);
  const scaleFactor =
    newWeeklyHours < currentRoadmap.weeklyHoursTarget ? 0.8 : 1.0;

  const updatedPhases = currentRoadmap.phases.map((phase, pIdx) => ({
    ...phase,
    milestones: phase.milestones.map((ms, mIdx) => {
      const scaledTasks = ms.tasks.map((t) => ({
        ...t,
        estimatedHours: t.completed
          ? t.estimatedHours
          : Math.max(1, Number((t.estimatedHours * scaleFactor).toFixed(1)))
      }));

      if (extraPrepTasks.length > 0 && pIdx === currentRoadmap.phases.length - 1 && mIdx === 0) {
        extraPrepTasks.forEach((prep, idx) => {
          scaledTasks.push({
            id: `task-prep-${Date.now()}-${idx}`,
            title: `[Opportunity Prep] ${prep}`,
            estimatedHours: 2.5,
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
    weeklyHoursTarget: newWeeklyHours,
    estimatedTotalWeeksNote: `Revised pace for ${newWeeklyHours}h/week (Offline Demo Proposal — estimated timeline adjusts proportionally without dropping core prerequisites).`,
    sourceMode: "offline_demo_fallback",
    phases: updatedPhases
  });

  const newMetrics = calculateRoadmapProgress(proposedDraft);

  return {
    id: `prop-demo-${Date.now()}`,
    createdAt: new Date().toISOString(),
    triggerReason: reason,
    status: "pending",
    sourceMode: "offline_demo_fallback",
    whatWillChange:
      extraPrepTasks.length > 0
        ? `Integrates ${extraPrepTasks.length} targeted opportunity preparation task(s) into "${currentRoadmap.phases[currentRoadmap.phases.length - 1]?.title}" and recalibrates weekly target to ${newWeeklyHours}h/week.`
        : `Adjusts weekly study allocation from ${currentRoadmap.weeklyHoursTarget}h/week to ${newWeeklyHours}h/week, streamlining incomplete task scopes so each weekly sprint remains achievable.`,
    whyItShouldChange:
      "Maintaining an unrealistic weekly target causes streak breakdown during busy college weeks; right-sizing task scope preserves momentum and protects completed milestones.",
    retainedMilestoneTitles: currentRoadmap.phases.flatMap((p) =>
      p.milestones.map((m) => m.title)
    ),
    addedTasksSummary:
      extraPrepTasks.length > 0
        ? extraPrepTasks.map((t) => `[Opportunity Prep] ${t}`)
        : ["Focused weekly checkpoint scopes sized to your updated availability"],
    removedOrDeferredTasksSummary:
      newWeeklyHours < currentRoadmap.weeklyHoursTarget
        ? ["Trimmed optional scope creep on incomplete tasks (~20% tighter scope per task) while keeping core deliverables intact"]
        : [],
    workloadImpact: {
      previousWeeklyHours: currentRoadmap.weeklyHoursTarget,
      proposedWeeklyHours: newWeeklyHours,
      previousTotalHours: prevMetrics.totalHours,
      proposedTotalHours: newMetrics.totalHours,
      summary: `Weekly commitment shifts ${currentRoadmap.weeklyHoursTarget}h -> ${newWeeklyHours}h/wk; estimated remaining duration ~${newMetrics.estimatedRemainingWeeks ?? "?"} weeks.`
    },
    importantTradeOffs: [
      newWeeklyHours < currentRoadmap.weeklyHoursTarget
        ? "Calendar completion stretches slightly in exchange for sustainable weekly consistency during exams/coursework."
        : "Higher weekly commitment accelerates portfolio completion but requires disciplined calendar blocking.",
      "All previously completed tasks and prerequisite dependencies remain 100% preserved."
    ],
    proposedRoadmap: proposedDraft
  };
}

export function buildOfflineDemoWeeklyPlan(
  twin: CareerDigitalTwin
): WeeklyActionPlan {
  const budget = twin.assessment.weeklyHoursAvailable;
  const roadmap = twin.activeRoadmap;
  const openTasks: { id: string; title: string; hours: number; msId: string }[] = [];

  if (roadmap) {
    const norm = recomputeMilestoneStatuses(roadmap);
    for (const p of norm.phases) {
      for (const m of p.milestones) {
        if (m.status === "available" || m.status === "in_progress") {
          for (const t of m.tasks) {
            if (!t.completed) {
              openTasks.push({ id: t.id, title: t.title, hours: t.estimatedHours, msId: m.id });
            }
          }
        }
      }
    }
  }

  const primary = openTasks[0] ?? {
    id: "exp-1",
    title: "Complete initial exploration activity for your shortlisted career direction",
    hours: Math.min(3, budget),
    msId: undefined
  };

  const rawPlan: WeeklyActionPlan = {
    id: `wk-demo-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    weekFocus: roadmap
      ? `Execute unlocked tasks for ${roadmap.careerGoal} within ${budget}h budget`
      : `Focused career exploration sprint (${budget}h budget)`,
    availableHoursBudget: budget,
    allocatedHoursTotal: budget,
    nextBestAction: {
      title: primary.title,
      rationale: "Highest-leverage unlocked prerequisite task in your active roadmap.",
      estimatedHours: Math.min(primary.hours, budget),
      linkedMilestoneId: primary.msId
    },
    items: [
      ...openTasks.slice(0, 3).map((t, i) => ({
        id: `wpi-${i + 1}`,
        title: t.title,
        category: "milestone_task" as const,
        hours: t.hours,
        priority: (i === 0 ? "high" : "medium") as "high" | "medium",
        completed: false,
        linkedTaskId: t.id
      })),
      {
        id: "wpi-review",
        title: "Document weekly progress notes & verify understanding without copy-pasting",
        category: "skill_gap",
        hours: 1.5,
        priority: "medium",
        completed: false
      }
    ],
    sourceMode: "offline_demo_fallback"
  };

  return enforceWeeklyHoursCap(rawPlan, budget);
}

export function buildOfflineDemoMentorReply(
  message: string,
  twin: CareerDigitalTwin
): MentorResponseAI {
  const progress = calculateRoadmapProgress(twin.activeRoadmap);
  const selectedRec = twin.recommendations.find((r) => r.id === twin.selectedCareerId);
  const lower = message.toLowerCase();

  const wantsRevision =
    lower.includes("less time") ||
    lower.includes("exam") ||
    lower.includes("hours") ||
    lower.includes("revise") ||
    lower.includes("busy");

  return {
    specialistUsed: wantsRevision ? "plan_reviewer" : "career_coach",
    detectedIntent: wantsRevision
      ? "Schedule / workload constraint adjustment"
      : "Contextual guidance grounded in Digital Twin",
    replyMarkdown: `[Offline Demo Mentor Fixture — Configure \`GEMINI_API_KEY\` for live Gemini reasoning]\n\nBased on your **Career Digital Twin** (${twin.displayName}, **${twin.assessment.weeklyHoursAvailable}h/week**, stage: **${twin.assessment.educationStage}**):\n\n- **Current Direction:** ${selectedRec?.careerName ?? twin.activeRoadmap?.careerGoal ?? "Exploring options"}\n- **Roadmap Progress:** ${progress.completedTasks}/${progress.totalTasks} tasks complete (${progress.percentComplete}%)\n- **Key Constraint Respected:** ${twin.assessment.constraints[0] ?? "Free learning budget"}\n\n${
      wantsRevision
        ? "Since your schedule or exam load is shifting, avoid abandoning your roadmap. Instead, generate a **Proposed Roadmap Revision** on the Roadmap tab so you can inspect the exact task changes before approving."
        : "Focus on completing your single **Next Best Action** first rather than juggling multiple tutorials at once."
    }`,
    keyTakeaways: [
      `Active budget is ${twin.assessment.weeklyHoursAvailable} hours/week`,
      `${progress.completedMilestones}/${progress.totalMilestones} milestones completed so far`,
      "Small shipped artifacts beat passive video watching"
    ],
    suggestedNextSteps: [
      wantsRevision
        ? "Open Roadmap -> Update Weekly Hours to generate an inspectable revision proposal"
        : "Complete the next unlocked task in Phase 1 and log progress",
      "Check Opportunity Radar for verified portals matching your stage"
    ],
    suggestRoadmapRevisionReason: wantsRevision
      ? "Student mentioned reduced study hours / exam workload in AI Mentor."
      : undefined
  };
}
