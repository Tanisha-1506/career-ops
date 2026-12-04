import { z } from "zod";

export const EducationStageSchema = z.enum([
  "class_10",
  "intermediate",
  "undergraduate",
  "final_year",
  "graduate_early_career"
]);

export const CareerDomainSchema = z.enum([
  "technology",
  "engineering",
  "healthcare_medicine",
  "business_management",
  "commerce_finance",
  "law_policy",
  "science_research",
  "design_creative",
  "arts_humanities",
  "vocational_skilled"
]);

export const SkillConfidenceSchema = z.enum([
  "beginner",
  "intermediate",
  "advanced"
]);

export const LearningBudgetSchema = z.enum([
  "free_only",
  "low_under_2000_inr",
  "moderate",
  "flexible",
  "undecided"
]);

export const LearningStyleSchema = z.enum([
  "project_based",
  "video_visual",
  "reading_documentation",
  "structured_courses",
  "mixed",
  "undecided"
]);

export const SourceModeSchema = z.enum([
  "live_gemini",
  "deterministic_offline",
  "offline_demo_fallback"
]);

export const SkillEntrySchema = z.object({
  name: z.string().trim().min(1).max(80),
  confidence: SkillConfidenceSchema,
  verifiedByMilestone: z.boolean().optional(),
  evidenceMilestoneId: z.string().max(80).optional()
});

export const DemonstratedCompetencySchema = z.object({
  skill: z.string().trim().min(1).max(100),
  milestoneId: z.string().min(1).max(80),
  milestoneTitle: z.string().min(1).max(160),
  verifiedAt: z.string()
});

export const FollowUpQASchema = z.object({
  question: z.string().trim().min(1).max(300),
  answer: z.string().trim().min(1).max(1000)
});

export const AssessmentDataSchema = z.object({
  educationStage: EducationStageSchema,
  subjectsStudied: z.array(z.string().trim().min(1).max(80)).max(25),
  interests: z.array(z.string().trim().min(1).max(80)).max(25),
  existingSkills: z.array(SkillEntrySchema).max(40),
  strengths: z.array(z.string().trim().min(1).max(100)).max(20),
  careerPreferences: z.array(z.string().trim().min(1).max(100)).max(20),
  longTermGoals: z.string().trim().max(600).default("undecided"),
  weeklyHoursAvailable: z.number().min(0).max(60),
  learningBudget: LearningBudgetSchema,
  location: z.string().trim().max(120).default(""),
  constraints: z.array(z.string().trim().min(1).max(160)).max(20),
  preferredLearningStyle: LearningStyleSchema,
  unavailableDates: z.array(z.string().trim().min(1).max(80)).max(20).default([]),
  followUpQA: z.array(FollowUpQASchema).max(8).default([])
});

export const SuitabilityBandSchema = z.enum([
  "strong_alignment",
  "promising_fit",
  "worth_exploring"
]);

export const SuitabilityIndicatorSchema = z.object({
  band: SuitabilityBandSchema,
  disclaimer: z.string().min(10).max(320),
  contributingFactors: z.array(z.string().min(2).max(200)).min(1).max(6)
});

export const CareerRecommendationSchema = z.object({
  id: z.string().min(1).max(80),
  careerName: z.string().min(2).max(120),
  domain: CareerDomainSchema,
  conciseDescription: z.string().min(10).max(500),
  isExploratoryFraming: z.boolean(),
  suitabilityIndicator: SuitabilityIndicatorSchema,
  reasonsForSuitability: z.array(z.string().min(3).max(260)).min(1).max(6),
  relevantInterestsAndStrengths: z.array(z.string().min(2).max(160)).min(1).max(8),
  prerequisites: z.array(z.string().min(2).max(200)).min(1).max(8),
  potentialSkillGaps: z.array(z.string().min(2).max(200)).min(1).max(8),
  challengesAndTradeOffs: z.array(z.string().min(3).max(260)).min(1).max(6),
  alternativePathways: z.array(z.string().min(2).max(160)).min(1).max(6),
  importantUncertainty: z.string().min(5).max(350),
  suggestedExplorationActivity: z.string().min(5).max(350),
  supportingSourceIds: z.array(z.string().max(80)).max(6).default([]),
  status: z.enum(["suggested", "selected", "shortlisted", "rejected"]).default("suggested"),
  sourceMode: SourceModeSchema
});

export const CareerRecommendationsResponseSchema = z.object({
  recommendations: z
    .array(
      CareerRecommendationSchema.omit({
        status: true,
        sourceMode: true,
        supportingSourceIds: true
      })
    )
    .min(3)
    .max(5),
  analystSummary: z.string().min(10).max(600)
});

export const FollowUpQuestionsResponseSchema = z.object({
  needsFollowUp: z.boolean(),
  rationale: z.string().max(300),
  questions: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        question: z.string().min(5).max(240),
        hint: z.string().max(180).optional()
      })
    )
    .max(3)
});

export const RoadmapResourceSchema = z.object({
  title: z.string().min(2).max(160),
  type: z.enum(["documentation", "course", "book", "practice", "official_portal"]),
  cost: z.enum(["free", "paid"]),
  url: z.string().url().optional()
});

export const RoadmapTaskSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().min(3).max(220),
  estimatedHours: z.number().min(0.5).max(80),
  priority: z.enum(["high", "medium", "low"]).default("medium"),
  completed: z.boolean().default(false),
  completedAt: z.string().optional()
});

export const RoadmapMilestoneSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().min(3).max(160),
  description: z.string().min(5).max(450),
  estimatedHours: z.number().min(0.5).max(200),
  prerequisiteMilestoneIds: z.array(z.string().max(80)).max(10).default([]),
  skillOutcomes: z.array(z.string().min(2).max(100)).min(1).max(8),
  suggestedResources: z.array(RoadmapResourceSchema).max(5).default([]),
  completionCriteria: z.string().min(5).max(300),
  status: z.enum(["locked", "available", "in_progress", "completed"]).default("available"),
  completedAt: z.string().optional(),
  tasks: z.array(RoadmapTaskSchema).min(1).max(8)
});

export const RoadmapPhaseSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().min(3).max(140),
  order: z.number().int().min(1).max(10),
  summary: z.string().min(5).max(350),
  milestones: z.array(RoadmapMilestoneSchema).min(1).max(6)
});

export const CareerRoadmapSchema = z.object({
  id: z.string().min(1).max(80),
  version: z.number().int().min(1),
  versionLabel: z.string().min(2).max(30),
  createdAt: z.string(),
  careerGoal: z.string().min(2).max(140),
  domain: CareerDomainSchema,
  weeklyHoursTarget: z.number().min(0).max(60),
  estimatedTotalWeeksNote: z.string().min(10).max(320),
  sourceMode: SourceModeSchema,
  phases: z.array(RoadmapPhaseSchema).min(2).max(6)
});

export const GeneratedRoadmapAISchema = z.object({
  careerGoal: z.string().min(2).max(140),
  domain: CareerDomainSchema,
  estimatedTotalWeeksNote: z.string().min(10).max(320),
  phases: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        title: z.string().min(3).max(140),
        order: z.number().int().min(1).max(10),
        summary: z.string().min(5).max(350),
        milestones: z
          .array(
            z.object({
              id: z.string().min(1).max(80),
              title: z.string().min(3).max(160),
              description: z.string().min(5).max(450),
              estimatedHours: z.number().min(1).max(200),
              prerequisiteMilestoneIds: z.array(z.string().max(80)).max(10).default([]),
              skillOutcomes: z.array(z.string().min(2).max(100)).min(1).max(8),
              suggestedResources: z
                .array(
                  z.object({
                    title: z.string().min(2).max(160),
                    type: z.enum([
                      "documentation",
                      "course",
                      "book",
                      "practice",
                      "official_portal"
                    ]),
                    cost: z.enum(["free", "paid"])
                  })
                )
                .max(4)
                .default([]),
              completionCriteria: z.string().min(5).max(300),
              tasks: z
                .array(
                  z.object({
                    id: z.string().min(1).max(80),
                    title: z.string().min(3).max(220),
                    estimatedHours: z.number().min(0.5).max(80)
                  })
                )
                .min(2)
                .max(6)
            })
          )
          .min(1)
          .max(4)
      })
    )
    .min(4)
    .max(5)
});

export const RoadmapRevisionProposalSchema = z.object({
  id: z.string().min(1).max(80),
  createdAt: z.string(),
  triggerReason: z.string().min(3).max(300),
  status: z.enum(["pending", "approved", "rejected"]),
  decidedAt: z.string().optional(),
  sourceMode: SourceModeSchema,
  whatWillChange: z.string().min(10).max(600),
  whyItShouldChange: z.string().min(10).max(600),
  retainedMilestoneTitles: z.array(z.string().min(1).max(160)).max(30),
  addedTasksSummary: z.array(z.string().min(1).max(220)).max(20),
  removedOrDeferredTasksSummary: z.array(z.string().min(1).max(220)).max(20),
  workloadImpact: z.object({
    previousWeeklyHours: z.number().min(0).max(60),
    proposedWeeklyHours: z.number().min(0).max(60),
    previousTotalHours: z.number().min(0),
    proposedTotalHours: z.number().min(0),
    summary: z.string().min(5).max(350)
  }),
  importantTradeOffs: z.array(z.string().min(3).max(260)).min(1).max(6),
  proposedRoadmap: CareerRoadmapSchema
});

export const GeneratedRevisionAISchema = z.object({
  whatWillChange: z.string().min(10).max(600),
  whyItShouldChange: z.string().min(10).max(600),
  addedTasksSummary: z.array(z.string().min(1).max(220)).max(15),
  removedOrDeferredTasksSummary: z.array(z.string().min(1).max(220)).max(15),
  workloadSummary: z.string().min(5).max(350),
  importantTradeOffs: z.array(z.string().min(3).max(260)).min(1).max(6),
  updatedRoadmap: GeneratedRoadmapAISchema
});

export const OpportunityCategorySchema = z.enum([
  "hackathon",
  "buildathon",
  "internship",
  "scholarship",
  "fellowship",
  "workshop",
  "coding_competition",
  "research",
  "educational_event",
  "official_portal"
]);

export const VerificationStatusSchema = z.enum([
  "verified_official_portal",
  "live_search_unverified_details",
  "curated_demo_sample"
]);

export const OpportunityItemSchema = z.object({
  id: z.string().min(1).max(100),
  title: z.string().min(3).max(180),
  provider: z.string().min(2).max(140),
  category: OpportunityCategorySchema,
  domains: z.array(CareerDomainSchema).min(1),
  sourceUrl: z.string().url(),
  deadline: z.string().min(2).max(100),
  recordKind: z.enum(["recurring_opportunity", "reference_portal", "demo_sample"]).default("recurring_opportunity"),
  region: z.string().min(2).max(80).default("India"),
  expiresAt: z.string().nullable().default(null),
  knownEligibility: z.object({
    allowedStages: z.array(EducationStageSchema).optional(),
    requiredSkills: z.array(z.string().max(80)).optional(),
    locationRestriction: z.string().max(120).optional(),
    maxBudgetAllowed: LearningBudgetSchema.optional(),
    summary: z.string().min(3).max(300),
    isKnown: z.boolean()
  }),
  sourceVerifiedAt: z.string().nullable(),
  verificationStatus: VerificationStatusSchema,
  provenanceLabel: z.string().min(3).max(140),
  relevantSkills: z.array(z.string().min(1).max(80)).max(12),
  preparationRequirements: z.array(z.string().min(3).max(220)).min(1).max(6),
  personalisedRelevanceExplanation: z.string().max(450).optional()
});

export const OpportunityAnalysisAISchema = z.object({
  matches: z
    .array(
      z.object({
        opportunityId: z.string().min(1).max(100),
        personalisedRelevanceExplanation: z.string().min(10).max(400),
        readinessLevel: z.enum(["ready_now", "needs_targeted_prep", "stretch_goal"]),
        missingSkills: z.array(z.string().max(80)).max(6),
        recommendedPrepTasks: z.array(z.string().min(3).max(200)).min(1).max(4)
      })
    )
    .max(12),
  radarSummary: z.string().min(10).max(450)
});

export const WeeklyPlanItemSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().min(3).max(220),
  category: z.enum(["milestone_task", "skill_gap", "opportunity_prep", "exploration"]),
  hours: z.number().min(0.5).max(40),
  priority: z.enum(["high", "medium", "low"]),
  completed: z.boolean().default(false),
  linkedTaskId: z.string().optional(),
  fitNote: z.string().max(180).optional()
});

export const WeeklyActionPlanSchema = z.object({
  id: z.string().min(1).max(80),
  generatedAt: z.string(),
  weekFocus: z.string().min(5).max(220),
  isPaused: z.boolean().default(false),
  availableHoursBudget: z.number().min(0).max(60),
  allocatedHoursTotal: z.number().min(0).max(60),
  deferredTasksCount: z.number().int().min(0).default(0),
  nextBestAction: z.object({
    title: z.string().min(3).max(200),
    rationale: z.string().min(5).max(350),
    estimatedHours: z.number().min(0).max(20),
    linkedMilestoneId: z.string().optional()
  }),
  items: z.array(WeeklyPlanItemSchema).max(10),
  sourceMode: SourceModeSchema
});

export const WeeklyPlanAISchema = z.object({
  weekFocus: z.string().min(5).max(220),
  nextBestAction: z.object({
    title: z.string().min(3).max(200),
    rationale: z.string().min(5).max(350),
    estimatedHours: z.number().min(0.5).max(20),
    linkedMilestoneId: z.string().optional()
  }),
  items: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        title: z.string().min(3).max(220),
        category: z.enum(["milestone_task", "skill_gap", "opportunity_prep", "exploration"]),
        hours: z.number().min(0.5).max(40),
        priority: z.enum(["high", "medium", "low"]),
        linkedTaskId: z.string().optional()
      })
    )
    .min(1)
    .max(8)
});

export const SpecialistRoleSchema = z.enum([
  "career_analyst",
  "roadmap_architect",
  "opportunity_analyst",
  "career_coach",
  "plan_reviewer"
]);

export const MentorResponseAISchema = z.object({
  specialistUsed: SpecialistRoleSchema,
  detectedIntent: z.string().min(3).max(140),
  replyMarkdown: z.string().min(10).max(2500),
  keyTakeaways: z.array(z.string().min(3).max(200)).min(1).max(5),
  suggestedNextSteps: z.array(z.string().min(3).max(200)).min(1).max(4),
  suggestRoadmapRevisionReason: z.string().max(240).optional()
});

export const MentorMessageSchema = z.object({
  id: z.string().min(1).max(80),
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(3000),
  createdAt: z.string(),
  specialistUsed: SpecialistRoleSchema.optional(),
  detectedIntent: z.string().optional(),
  keyTakeaways: z.array(z.string()).optional(),
  suggestedNextSteps: z.array(z.string()).optional(),
  suggestRoadmapRevisionReason: z.string().optional(),
  sourceMode: SourceModeSchema.optional()
});

export const ProgressEventSchema = z.object({
  id: z.string().min(1).max(80),
  timestamp: z.string(),
  type: z.enum([
    "profile_created",
    "assessment_completed",
    "career_selected",
    "task_completed",
    "milestone_completed",
    "constraints_updated",
    "proposal_created",
    "proposal_approved",
    "proposal_rejected",
    "weekly_plan_generated",
    "resume_updated",
    "demo_loaded",
    "twin_recovered"
  ]),
  summary: z.string().min(3).max(300)
});

export const ResumeEducationEntrySchema = z.object({
  id: z.string().min(1).max(80),
  institution: z.string().min(2).max(160),
  credential: z.string().min(2).max(160),
  year: z.string().min(2).max(60),
  scoreNote: z.string().max(80).default("")
});

export const ResumeProjectEntrySchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().min(2).max(160),
  subtitle: z.string().max(160).default(""),
  period: z.string().max(60).default(""),
  linkUrl: z.string().max(300).default(""),
  bullets: z.array(z.string().min(3).max(260)).min(1).max(5),
  isVerifiedFromTwin: z.boolean().default(false),
  sourceMilestoneId: z.string().max(80).optional()
});

export const ResumeTemplateModeSchema = z.enum([
  "ats_internship_resume",
  "academic_scholarship_cv",
  "proof_of_work_brief"
]);

export const ResumeDraftSchema = z.object({
  templateMode: ResumeTemplateModeSchema.default("ats_internship_resume"),
  fullName: z.string().min(1).max(100),
  headline: z.string().min(3).max(160),
  email: z.string().max(120).default(""),
  location: z.string().max(120).default(""),
  portfolioOrGithubUrl: z.string().max(300).default(""),
  linkedinUrl: z.string().max(300).default(""),
  summary: z.string().min(10).max(650),
  targetOpportunityId: z.string().nullable().default(null),
  includeInProgressRoadmap: z.boolean().default(true),
  educationEntries: z.array(ResumeEducationEntrySchema).max(6).default([]),
  projectsAndProof: z.array(ResumeProjectEntrySchema).max(10).default([]),
  achievements: z.array(z.string().min(3).max(220)).max(10).default([]),
  updatedAt: z.string()
});

export const CareerDigitalTwinSchema = z.object({
  schemaVersion: z.union([z.literal(1), z.literal(2)]).default(2),
  profileId: z.string().min(1).max(80),
  displayName: z.string().trim().min(1).max(80),
  isDemoProfile: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
  assessmentCompleted: z.boolean().default(false),
  assessment: AssessmentDataSchema,
  demonstratedCompetencies: z.array(DemonstratedCompetencySchema).default([]),
  selectedCareerId: z.string().nullable().default(null),
  recommendations: z.array(CareerRecommendationSchema).default([]),
  analystSummary: z.string().default(""),
  activeRoadmap: CareerRoadmapSchema.nullable().default(null),
  roadmapVersions: z.array(CareerRoadmapSchema).default([]),
  proposals: z.array(RoadmapRevisionProposalSchema).default([]),
  weeklyPlan: WeeklyActionPlanSchema.nullable().default(null),
  savedOpportunityIds: z.array(z.string()).default([]),
  opportunityReadinessCache: z
    .record(
      z.string(),
      z.object({
        personalisedRelevanceExplanation: z.string(),
        readinessLevel: z.enum(["ready_now", "needs_targeted_prep", "stretch_goal"]),
        missingSkills: z.array(z.string()),
        recommendedPrepTasks: z.array(z.string()),
        sourceMode: SourceModeSchema
      })
    )
    .default({}),
  mentorMessages: z.array(MentorMessageSchema).default([]),
  resumeDraft: ResumeDraftSchema.nullable().default(null),
  progressEvents: z.array(ProgressEventSchema).default([])
});

export const KnowledgeRecordSchema = z.object({
  id: z.string().min(1).max(80),
  category: z.enum([
    "career_pathway",
    "stream_pathway",
    "entrance_exam",
    "learning_resource",
    "scholarship_portal"
  ]),
  title: z.string().min(2).max(160),
  domain: CareerDomainSchema,
  stages: z.array(EducationStageSchema).min(1),
  region: z.string().min(2).max(80),
  summary: z.string().min(10).max(500),
  prerequisites: z.array(z.string().max(180)),
  keySubjects: z.array(z.string().max(80)),
  coreSkills: z.array(z.string().max(80)),
  estimatedCostNote: z.string().min(3).max(200),
  sourceUrl: z.string().url(),
  verifiedAt: z.string(),
  verificationStatus: z.enum(["verified_official_source", "verified_curriculum_guide"]),
  expiresAt: z.string().nullable()
});
