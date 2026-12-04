import {
  AssessmentData,
  CareerDigitalTwin,
  CareerRecommendation,
  CareerRoadmap,
  MentorResponseAI,
  RoadmapRevisionProposal,
  WeeklyActionPlan
} from "@/types/forge";
import {
  generateDeterministicMentorReply,
  generateDeterministicRecommendations,
  generateDeterministicRevisionProposal,
  generateDeterministicRoadmap
} from "@/lib/domain/intelligence";
import { buildDeterministicWeeklyPlan } from "@/lib/domain/weekly-scheduler";

/**
 * Primary Showcase Persona (User Confirmed: Class 10 Priority):
 * Ananya — Class 10 Student exploring post-Class 10 streams (MPC, BiPC, Commerce, Design/Humanities)
 * without premature career lock-in, balancing board exams on 6h/week & ₹0 free budget.
 */
export const DEMO_STUDENT_PROFILE_ID = "demo-class10-ananya";

export function createDemoStudentTwin(
  preset: "class10" | "engineering" | "commerce" = "class10"
): CareerDigitalTwin {
  const now = new Date().toISOString();
  const class10Assessment: AssessmentData = {
    educationStage: "class_10",
    subjectsStudied: [
      "Mathematics",
      "Science (Physics, Chemistry, Biology)",
      "Social Studies",
      "English"
    ],
    interests: [
      "Biology & Human Health",
      "Mathematics",
      "Visual Storytelling & Design",
      "How everyday technology works"
    ],
    existingSkills: [
      { name: "Visual Sketching & Diagrams", confidence: "intermediate" },
      { name: "Class 10 Mathematics", confidence: "intermediate" },
      { name: "Basic Python Curiosity", confidence: "beginner" }
    ],
    strengths: [
      "Curiosity across both science and creative subjects",
      "Clear note-taking",
      "Empathy and observation"
    ],
    careerPreferences: [
      "Undecided — want clarity on Class 11 stream choice",
      "Practical social impact",
      "Keep multiple strong options open"
    ],
    longTermGoals:
      "Unsure whether to choose MPC, BiPC, Commerce, or Design/Humanities after Class 10 — want to explore calmly without rushing into an irreversible decision.",
    weeklyHoursAvailable: 6,
    learningBudget: "free_only",
    location: "Hyderabad, India",
    constraints: [
      "Class 10 board exam preparation comes first",
      "₹0 free official resources only — no paid coaching",
      "Want to discuss findings with parents and school teachers"
    ],
    preferredLearningStyle: "mixed",
    unavailableDates: [],
    followUpQA: [
      {
        question:
          "When studying Science and Mathematics right now, which activities feel most energising rather than like memorisation?",
        answer:
          "I love understanding how biological systems work and drawing clear diagrams, and I also enjoy solving logical math puzzles."
      }
    ]
  };

  const profileConfig =
    preset === "engineering"
      ? {
          profileId: "demo-ug-aarav",
          displayName: "Aarav (Demo — 2nd Yr Engineering)",
          assessment: structuredClone(SYNTHETIC_TEST_ASSESSMENTS.secondYearEngineering),
          summary:
            "Loaded Demo Persona: 2nd-Year B.Tech Engineering student (10h/wk, ₹0 budget)."
        }
      : preset === "commerce"
      ? {
          profileId: "demo-com-rohan",
          displayName: "Rohan (Demo — B.Com Finance & Policy)",
          assessment: structuredClone(
            SYNTHETIC_TEST_ASSESSMENTS.nonTechHealthcareCommerce
          ),
          summary:
            "Loaded Demo Persona: B.Com Commerce & Policy student (8h/wk)."
        }
      : {
          profileId: DEMO_STUDENT_PROFILE_ID,
          displayName: "Ananya (Demo — Class 10 Explorer)",
          assessment: class10Assessment,
          summary:
            "Loaded Primary Demo Persona: Class 10 student exploring stream & career options (6h/wk, free budget, board-exam safe)."
        };

  const { recommendations, analystSummary } = generateDeterministicRecommendations(
    profileConfig.assessment
  );
  const topRec = recommendations[0];
  const activeRoadmap = topRec
    ? generateDeterministicRoadmap(
        topRec.careerName,
        profileConfig.assessment,
        topRec.domain
      )
    : null;

  const baseTwin: CareerDigitalTwin = {
    schemaVersion: 2,
    profileId: profileConfig.profileId,
    displayName: profileConfig.displayName,
    isDemoProfile: true,
    createdAt: now,
    updatedAt: now,
    assessmentCompleted: true,
    assessment: profileConfig.assessment,
    demonstratedCompetencies: [],
    selectedCareerId: topRec?.id ?? null,
    recommendations,
    analystSummary,
    activeRoadmap,
    roadmapVersions: [],
    proposals: [],
    weeklyPlan: null,
    savedOpportunityIds: [],
    opportunityReadinessCache: {},
    mentorMessages: [],
    resumeDraft: null,
    progressEvents: [
      {
        id: `evt-demo-init-${Date.now()}`,
        timestamp: now,
        type: "demo_loaded",
        summary: profileConfig.summary
      }
    ]
  };

  return {
    ...baseTwin,
    weeklyPlan: buildDeterministicWeeklyPlan(baseTwin)
  };
}

/**
 * Multi-stage synthetic profiles preserved for undergraduate & non-tech testing/switching.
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
    weeklyHoursAvailable: 6,
    learningBudget: "free_only",
    location: "Hyderabad, India",
    constraints: ["Preparing for Class 10 board exams", "Needs low-stress exploration"],
    preferredLearningStyle: "video_visual",
    unavailableDates: [],
    followUpQA: []
  },
  secondYearEngineering: {
    educationStage: "undergraduate",
    subjectsStudied: [
      "Engineering Mathematics",
      "Programming in Python",
      "Linear Algebra & Probability",
      "Data Structures"
    ],
    interests: ["Mathematics", "Technology", "Analytical Problem Solving"],
    existingSkills: [
      { name: "Python", confidence: "beginner" },
      { name: "Engineering Mathematics", confidence: "intermediate" }
    ],
    strengths: ["Logical reasoning", "Consistent study habits"],
    careerPreferences: ["High learning growth", "Practical impact"],
    longTermGoals:
      "Move from career confusion to one clear applied tech/analytical direction before 3rd-year internships.",
    weeklyHoursAvailable: 10,
    learningBudget: "free_only",
    location: "Hyderabad, India",
    constraints: ["No portfolio yet", "Free resources only", "2nd-year B.Tech exams"],
    preferredLearningStyle: "project_based",
    unavailableDates: [],
    followUpQA: []
  },
  nonTechHealthcareCommerce: {
    educationStage: "undergraduate",
    subjectsStudied: ["Commerce", "Accountancy", "Economics", "Business Statistics"],
    interests: ["Financial Markets", "Economics", "Public Policy"],
    existingSkills: [
      { name: "Spreadsheet Modelling", confidence: "intermediate" },
      { name: "Accountancy", confidence: "intermediate" }
    ],
    strengths: ["Structured writing", "Numerical accuracy"],
    careerPreferences: ["Financial stability", "Research & deep analysis"],
    longTermGoals: "Work in financial analysis, economic research, or regulatory policy.",
    weeklyHoursAvailable: 8,
    learningBudget: "low_under_2000_inr",
    location: "Mumbai, India",
    constraints: ["B.Com semester schedule"],
    preferredLearningStyle: "structured_courses",
    unavailableDates: [],
    followUpQA: []
  }
};

// Re-export backward-compatible wrappers backed by the deterministic engine
export function buildOfflineDemoRecommendations(assessment: AssessmentData): {
  recommendations: CareerRecommendation[];
  analystSummary: string;
} {
  return generateDeterministicRecommendations(assessment);
}

export function buildOfflineDemoRoadmap(
  careerGoal: string,
  assessment: AssessmentData,
  domain: CareerRoadmap["domain"] = "science_research"
): CareerRoadmap {
  return generateDeterministicRoadmap(careerGoal, assessment, domain);
}

export function buildOfflineDemoRevisionProposal(
  currentRoadmap: CareerRoadmap,
  newWeeklyHours: number,
  reason: string,
  extraPrepTasks: string[] = []
): RoadmapRevisionProposal {
  return generateDeterministicRevisionProposal(
    currentRoadmap,
    newWeeklyHours,
    reason,
    extraPrepTasks
  );
}

export function buildOfflineDemoWeeklyPlan(
  twin: CareerDigitalTwin
): WeeklyActionPlan {
  return buildDeterministicWeeklyPlan(twin);
}

export function buildOfflineDemoMentorReply(
  message: string,
  twin: CareerDigitalTwin
): MentorResponseAI {
  return generateDeterministicMentorReply(message, twin);
}
