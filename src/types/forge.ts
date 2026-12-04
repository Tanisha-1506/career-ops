import { z } from "zod";
import {
  AssessmentDataSchema,
  CareerDigitalTwinSchema,
  CareerDomainSchema,
  CareerRecommendationSchema,
  CareerRoadmapSchema,
  DemonstratedCompetencySchema,
  EducationStageSchema,
  KnowledgeRecordSchema,
  LearningBudgetSchema,
  LearningStyleSchema,
  MentorMessageSchema,
  MentorResponseAISchema,
  OpportunityCategorySchema,
  OpportunityItemSchema,
  ProgressEventSchema,
  ResumeDraftSchema,
  ResumeEducationEntrySchema,
  ResumeProjectEntrySchema,
  ResumeTemplateModeSchema,
  RoadmapMilestoneSchema,
  RoadmapPhaseSchema,
  RoadmapRevisionProposalSchema,
  RoadmapTaskSchema,
  SkillConfidenceSchema,
  SkillEntrySchema,
  SourceModeSchema,
  SpecialistRoleSchema,
  VerificationStatusSchema,
  WeeklyActionPlanSchema,
  WeeklyPlanItemSchema
} from "@/lib/validation/schemas";

export type EducationStage = z.infer<typeof EducationStageSchema>;
export type CareerDomain = z.infer<typeof CareerDomainSchema>;
export type SkillConfidence = z.infer<typeof SkillConfidenceSchema>;
export type LearningBudget = z.infer<typeof LearningBudgetSchema>;
export type LearningStyle = z.infer<typeof LearningStyleSchema>;
export type SourceMode = z.infer<typeof SourceModeSchema>;
export type SkillEntry = z.infer<typeof SkillEntrySchema>;
export type DemonstratedCompetency = z.infer<typeof DemonstratedCompetencySchema>;
export type AssessmentData = z.infer<typeof AssessmentDataSchema>;
export type CareerRecommendation = z.infer<typeof CareerRecommendationSchema>;
export type RoadmapTask = z.infer<typeof RoadmapTaskSchema>;
export type RoadmapMilestone = z.infer<typeof RoadmapMilestoneSchema>;
export type RoadmapPhase = z.infer<typeof RoadmapPhaseSchema>;
export type CareerRoadmap = z.infer<typeof CareerRoadmapSchema>;
export type RoadmapRevisionProposal = z.infer<typeof RoadmapRevisionProposalSchema>;
export type OpportunityCategory = z.infer<typeof OpportunityCategorySchema>;
export type VerificationStatus = z.infer<typeof VerificationStatusSchema>;
export type OpportunityItem = z.infer<typeof OpportunityItemSchema>;
export type WeeklyPlanItem = z.infer<typeof WeeklyPlanItemSchema>;
export type WeeklyActionPlan = z.infer<typeof WeeklyActionPlanSchema>;
export type SpecialistRole = z.infer<typeof SpecialistRoleSchema>;
export type MentorResponseAI = z.infer<typeof MentorResponseAISchema>;
export type MentorMessage = z.infer<typeof MentorMessageSchema>;
export type ProgressEvent = z.infer<typeof ProgressEventSchema>;
export type ResumeTemplateMode = z.infer<typeof ResumeTemplateModeSchema>;
export type ResumeEducationEntry = z.infer<typeof ResumeEducationEntrySchema>;
export type ResumeProjectEntry = z.infer<typeof ResumeProjectEntrySchema>;
export type ResumeDraft = z.infer<typeof ResumeDraftSchema>;
export type CareerDigitalTwin = z.infer<typeof CareerDigitalTwinSchema>;
export type KnowledgeRecord = z.infer<typeof KnowledgeRecordSchema>;

export type EligibilityResult = {
  status: "eligible" | "ineligible" | "unknown";
  reasons: string[];
};

export type RoadmapValidationResult = {
  valid: boolean;
  errors: string[];
  hasCycle: boolean;
  unknownPrerequisiteRefs: string[];
  duplicateIds: string[];
};

export type RoadmapProgressMetrics = {
  totalMilestones: number;
  completedMilestones: number;
  inProgressMilestones: number;
  lockedMilestones: number;
  totalTasks: number;
  completedTasks: number;
  totalHours: number;
  completedHours: number;
  remainingHours: number;
  percentComplete: number;
  estimatedRemainingWeeks: number | null;
  isPaused: boolean;
};

export type MomentumStats = {
  xp: number;
  level: number;
  levelTitle: string;
  completedTasksCount: number;
  completedMilestonesCount: number;
  clarityScoreLabel: string;
};

export type ScenarioInput = {
  weeklyHours: number;
  pauseWeeks: number;
  budget: LearningBudget;
  alternativeCareerId?: string | null;
  extraPrepHours: number;
  extraPrepLabel?: string;
};

export type ScenarioSimulationResult = {
  scenarioSummary: string;
  baselineRemainingHours: number;
  simulatedRemainingHours: number;
  baselineEstimatedWeeks: number | null;
  simulatedEstimatedWeeks: number | null;
  skillOverlapCount: number;
  reusableCompetencies: string[];
  additionalRequirements: string[];
  budgetImplication: string;
  assumptions: string[];
  tradeOffs: string[];
  uncertaintyNote: string;
};
