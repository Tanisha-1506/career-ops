import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  applyApprovedProposal,
  calculateRoadmapProgress,
  computeMomentumStats,
  createEmptyDigitalTwin,
  detectContextChangeAlerts,
  enforceStageFraming,
  evaluateOpportunityEligibility,
  getMissingPrerequisitesForMilestone,
  recomputeMilestoneStatuses,
  rejectProposal,
  toggleTaskCompletion
} from "@/lib/domain/career-engine";
import { validateRoadmapGraph } from "@/lib/domain/roadmap-validator";
import {
  buildDeterministicWeeklyPlan,
  enforceWeeklyHoursCap,
  generateWeeklyPlanIcs
} from "@/lib/domain/weekly-scheduler";
import { simulateCareerScenario } from "@/lib/domain/scenario-lab";
import {
  evaluateDeterministicOpportunityReadiness,
  generateDeterministicMentorReply,
  generateDeterministicRecommendations,
  generateDeterministicRevisionProposal,
  generateDeterministicRoadmap
} from "@/lib/domain/intelligence";
import {
  queryKnowledgeRecords,
  validateKnowledgeBase,
  VERIFIED_KNOWLEDGE_RECORDS
} from "@/lib/knowledge/career-kb";
import {
  buildResumeFromTwin,
  evaluateResumeReadiness,
  formatResumeAsMarkdown,
  formatResumeAsPlainText,
  syncCompletedMilestonesIntoResume
} from "@/lib/domain/resume-builder";
import {
  buildOfflineDemoRecommendations,
  buildOfflineDemoRevisionProposal,
  buildOfflineDemoRoadmap,
  buildOfflineDemoWeeklyPlan,
  createDemoStudentTwin,
  SYNTHETIC_TEST_ASSESSMENTS
} from "@/lib/domain/demo-profiles";
import { CURATED_OPPORTUNITIES } from "@/lib/domain/opportunities-catalog";
import { CareerDigitalTwinSchema } from "@/lib/validation/schemas";
import {
  clearAllLocalData,
  deleteProfileData,
  getActiveProfileId,
  getQuarantineCount,
  injectRawRecordForTesting,
  listProfiles,
  loadDigitalTwin,
  migrateAndRecoverTwin,
  saveDigitalTwin,
  setActiveProfileId
} from "@/lib/db/twin-store";

describe("Forge — Deterministic Domain, DAG, Scheduler, Scenario Lab & Storage Suite", () => {
  beforeEach(async () => {
    await clearAllLocalData();
  });

  it("1. prioritizes Class 10 Explorer persona with non-locking exploratory framing across streams", () => {
    const class10Twin = createDemoStudentTwin(); // defaults to Class 10 Ananya
    assert.equal(class10Twin.profileId, "demo-class10-ananya");
    assert.equal(class10Twin.assessment.educationStage, "class_10");
    assert.equal(class10Twin.schemaVersion, 2);

    const { recommendations, analystSummary } = generateDeterministicRecommendations(
      SYNTHETIC_TEST_ASSESSMENTS.class10Explorer
    );
    assert.ok(analystSummary.length > 20);
    assert.ok(recommendations.length >= 3);

    for (const rec of recommendations) {
      assert.equal(rec.isExploratoryFraming, true);
      assert.equal(rec.sourceMode, "deterministic_offline");
      assert.ok(rec.suitabilityIndicator.disclaimer.includes("Heuristic"));
    }

    const forced = enforceStageFraming(
      recommendations.map((r) => ({ ...r, isExploratoryFraming: false })),
      "class_10"
    );
    assert.equal(
      forced.every((r) => r.isExploratoryFraming),
      true
    );
  });

  it("2. supports non-technology careers (Commerce, Finance, Policy, Healthcare, Vocational) without CS hardcoding", () => {
    const nonTech = SYNTHETIC_TEST_ASSESSMENTS.nonTechHealthcareCommerce;
    const { recommendations } = generateDeterministicRecommendations(nonTech);

    const domains = recommendations.map((r) => r.domain);
    assert.ok(
      domains.includes("commerce_finance") || domains.includes("law_policy")
    );
    assert.equal(
      domains.every((d) => d !== "technology"),
      true
    );

    const commerceTwin = createDemoStudentTwin("commerce");
    assert.equal(commerceTwin.assessment.educationStage, "undergraduate");
    assert.ok(commerceTwin.activeRoadmap);
  });

  it("3. validates roadmap DAG strictly: rejects unknown prerequisites, self-loops, cycles, duplicate IDs, and backward phase links", () => {
    const engTwin = createDemoStudentTwin("engineering");
    const validRoadmap = generateDeterministicRoadmap(
      "Applied AI & Data Systems Engineer",
      engTwin.assessment,
      "technology"
    );

    const validCheck = validateRoadmapGraph(validRoadmap);
    assert.equal(validCheck.valid, true);
    assert.equal(validCheck.errors.length, 0);

    // Unknown prerequisite ID
    const unknownPrereqRoadmap = structuredClone(validRoadmap);
    unknownPrereqRoadmap.phases[0].milestones[0].prerequisiteMilestoneIds = [
      "ghost-milestone-999"
    ];
    const unknownCheck = validateRoadmapGraph(unknownPrereqRoadmap);
    assert.equal(unknownCheck.valid, false);
    assert.deepEqual(unknownCheck.unknownPrerequisiteRefs, ["ghost-milestone-999"]);
    assert.throws(
      () => recomputeMilestoneStatuses(unknownPrereqRoadmap),
      /Invalid roadmap dependency graph/
    );

    // Self-loop
    const selfLoopRoadmap = structuredClone(validRoadmap);
    const firstId = selfLoopRoadmap.phases[0].milestones[0].id;
    selfLoopRoadmap.phases[0].milestones[0].prerequisiteMilestoneIds = [firstId];
    assert.equal(validateRoadmapGraph(selfLoopRoadmap).valid, false);

    // 2-node circular dependency (ms0 <-> ms1 in same phase)
    const cycleRoadmap = structuredClone(validRoadmap);
    const msA = cycleRoadmap.phases[0].milestones[0];
    const msB = cycleRoadmap.phases[0].milestones[1];
    msA.prerequisiteMilestoneIds = [msB.id];
    msB.prerequisiteMilestoneIds = [msA.id];
    const cycleCheck = validateRoadmapGraph(cycleRoadmap);
    assert.equal(cycleCheck.valid, false);
    assert.equal(cycleCheck.hasCycle, true);

    // Duplicate milestone & task ID + duplicate phase order + non-positive hours + backward phase dependency
    const dupRoadmap = structuredClone(validRoadmap);
    dupRoadmap.phases[1].order = dupRoadmap.phases[0].order;
    dupRoadmap.phases[0].milestones[0].estimatedHours = 0;
    dupRoadmap.phases[0].milestones[0].tasks[0].estimatedHours = 0;
    dupRoadmap.phases[0].milestones[1].id = dupRoadmap.phases[0].milestones[0].id;
    dupRoadmap.phases[0].milestones[1].tasks[0].id =
      dupRoadmap.phases[0].milestones[0].tasks[0].id;
    const dupCheck = validateRoadmapGraph(dupRoadmap);
    assert.equal(dupCheck.valid, false);
    assert.ok(dupCheck.duplicateIds.length >= 2);

    const backwardPhaseRoadmap = structuredClone(validRoadmap);
    const phase2MsId = backwardPhaseRoadmap.phases[1].milestones[0].id;
    backwardPhaseRoadmap.phases[0].milestones[0].prerequisiteMilestoneIds = [phase2MsId];
    assert.equal(validateRoadmapGraph(backwardPhaseRoadmap).valid, false);
  });

  it("4. enforces prerequisite locks, tracks missing prerequisites, unlocks dependents, and reports 0 remaining weeks when 100% done", () => {
    const engTwin = createDemoStudentTwin("engineering");
    let current = buildOfflineDemoRoadmap(
      "Applied AI & Data Systems Engineer",
      engTwin.assessment
    );

    const ms1 = current.phases[0].milestones[0];
    const ms2 = current.phases[0].milestones[1];
    assert.equal(ms1.status, "available");
    assert.equal(ms2.status, "locked");

    // "Why is this locked?" helper returns ms1
    const missing = getMissingPrerequisitesForMilestone(current, ms2.id);
    assert.equal(missing.length, 1);
    assert.equal(missing[0].id, ms1.id);

    // Cannot complete task inside locked milestone
    const lockedAttempt = toggleTaskCompletion(current, ms2.tasks[0].id);
    assert.ok(lockedAttempt.error);

    // Complete all tasks in ms1 -> unlocks ms2
    let completedMilestoneTitle: string | undefined;
    for (const t of ms1.tasks) {
      const step = toggleTaskCompletion(current, t.id);
      assert.equal(step.error, undefined);
      current = step.updatedRoadmap;
      if (step.newlyCompletedMilestone) {
        completedMilestoneTitle = step.newlyCompletedMilestone.title;
      }
    }
    assert.equal(completedMilestoneTitle, ms1.title);
    assert.equal(current.phases[0].milestones[0].status, "completed");
    assert.equal(current.phases[0].milestones[1].status, "available");

    // Complete every remaining milestone in order -> verify 0 remaining weeks (regression fix for Math.max(1, 0))
    for (const phase of current.phases) {
      for (const ms of phase.milestones) {
        for (const t of ms.tasks) {
          const freshTask = current.phases
            .flatMap((p) => p.milestones)
            .flatMap((m) => m.tasks)
            .find((x) => x.id === t.id)!;
          if (!freshTask.completed) {
            const res = toggleTaskCompletion(current, t.id);
            assert.equal(res.error, undefined);
            current = res.updatedRoadmap;
          }
        }
      }
    }

    const doneMetrics = calculateRoadmapProgress(current);
    assert.equal(doneMetrics.percentComplete, 100);
    assert.equal(doneMetrics.remainingHours, 0);
    assert.equal(doneMetrics.estimatedRemainingWeeks, 0);
  });

  it("5. handles 0h/week study pauses, priority sorting, sprint splitting without silent truncation, and RFC 5545 .ics export", () => {
    const twin = createDemoStudentTwin("engineering");
    twin.assessment.weeklyHoursAvailable = 6;
    twin.assessment.unavailableDates = ["2026-12-05"];

    const plan = buildDeterministicWeeklyPlan(twin);
    assert.equal(plan.availableHoursBudget, 6);
    assert.ok(plan.allocatedHoursTotal <= 6);
    assert.equal(plan.isPaused, false);

    // Priority ranking + explicit Sprint Part 1 split when first task > budget
    const oversized = enforceWeeklyHoursCap(
      {
        ...plan,
        items: [
          {
            id: "low-1",
            title: "Low Priority Reading",
            category: "exploration",
            hours: 2,
            priority: "low",
            completed: false
          },
          {
            id: "high-big",
            title: "Major Foundational Build",
            category: "milestone_task",
            hours: 8,
            priority: "high",
            completed: false
          }
        ]
      },
      5
    );
    assert.equal(oversized.allocatedHoursTotal, 5);
    assert.equal(oversized.items.length, 1);
    assert.equal(oversized.items[0].id, "high-big");
    assert.ok(oversized.items[0].fitNote?.includes("Scoped Sprint Part 1"));
    assert.equal(oversized.deferredTasksCount, 1);

    // 0h/week Exam Pause
    const pausedPlan = enforceWeeklyHoursCap(plan, 0);
    assert.equal(pausedPlan.isPaused, true);
    assert.equal(pausedPlan.availableHoursBudget, 0);
    assert.equal(pausedPlan.allocatedHoursTotal, 0);
    assert.equal(pausedPlan.items.length, 0);
    assert.equal(pausedPlan.deferredTasksCount, plan.items.length);

    // RFC 5545 .ics export skipping unavailableDates
    const tomorrowIso = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    const tomorrowCompact = tomorrowIso.replace(/-/g, "");
    const ics = generateWeeklyPlanIcs(plan, "Applied AI", [tomorrowIso]);
    assert.ok(ics.startsWith("BEGIN:VCALENDAR"));
    assert.ok(ics.includes("PRODID:-//Forge//Weekly Planner 2.0//EN"));
    assert.ok(ics.includes("BEGIN:VEVENT"));
    assert.ok(ics.endsWith("END:VCALENDAR"));
    assert.equal(ics.includes(`DTSTART:${tomorrowCompact}`), false);
  });

  it("6. requires explicit approval for roadmap revisions (including 0h pause), preserves completed tasks, and detects context alerts", () => {
    let twin = createDemoStudentTwin("engineering");
    const initialRoadmap = twin.activeRoadmap!;
    const firstTaskId = initialRoadmap.phases[0].milestones[0].tasks[0].id;
    const afterTask = toggleTaskCompletion(initialRoadmap, firstTaskId).updatedRoadmap;
    twin = { ...twin, activeRoadmap: afterTask };

    const proposal = generateDeterministicRevisionProposal(
      afterTask,
      0,
      "Board/Semester examination pause"
    );
    twin = { ...twin, proposals: [proposal] };

    const rejectedState = rejectProposal(twin, proposal.id);
    assert.equal(rejectedState.activeRoadmap?.version, 1);
    assert.equal(rejectedState.proposals[0].status, "rejected");

    const approvedState = applyApprovedProposal(twin, proposal.id);
    assert.equal(approvedState.activeRoadmap?.version, 2);
    assert.equal(approvedState.activeRoadmap?.versionLabel, "v2.0");
    assert.equal(approvedState.activeRoadmap?.weeklyHoursTarget, 0);
    assert.equal(approvedState.roadmapVersions.length, 1);

    const preservedTask =
      approvedState.activeRoadmap?.phases[0].milestones[0].tasks.find(
        (t) => t.id === firstTaskId
      );
    assert.equal(preservedTask?.completed, true);

    const pausedProgress = calculateRoadmapProgress(approvedState.activeRoadmap);
    assert.equal(pausedProgress.isPaused, true);
    assert.equal(pausedProgress.estimatedRemainingWeeks, null);

    const momentum = computeMomentumStats(approvedState);
    assert.equal(momentum.clarityScoreLabel, "Paused Safely");
    assert.ok(momentum.xp > 100);

    const alerts = detectContextChangeAlerts(approvedState);
    assert.ok(alerts.length >= 1);
  });

  it("7. simulates what-if career & schedule scenarios without mutating the student's Digital Twin", () => {
    const twin = createDemoStudentTwin("class10");
    const snapshotBefore = JSON.stringify(twin);

    const pauseSim = simulateCareerScenario(twin, {
      weeklyHours: 0,
      pauseWeeks: 3,
      budget: "free_only",
      alternativeCareerId: null,
      extraPrepHours: 0,
      extraPrepLabel: ""
    });
    assert.equal(pauseSim.simulatedEstimatedWeeks, null);
    assert.ok(pauseSim.tradeOffs.some((t) => t.includes("0h/week")));

    const altRec = twin.recommendations.find((r) => r.id !== twin.selectedCareerId)!;
    const switchSim = simulateCareerScenario(twin, {
      weeklyHours: 8,
      pauseWeeks: 2,
      budget: "low_under_2000_inr",
      alternativeCareerId: altRec.id,
      extraPrepHours: 6,
      extraPrepLabel: "INSPIRE Science Fair Prep"
    });
    assert.ok((switchSim.simulatedEstimatedWeeks ?? 0) > 2);
    assert.ok(switchSim.scenarioSummary.includes(altRec.careerName));

    // Verify zero mutation of source twin
    assert.equal(JSON.stringify(twin), snapshotBefore);
  });

  it("8. validates Knowledge Base integrity, Opportunity eligibility/provenance, and Deterministic Mentor routing", () => {
    const kbCheck = validateKnowledgeBase();
    assert.equal(kbCheck.valid, true, kbCheck.errors.join("; "));
    assert.equal(kbCheck.staleRecordIds.length, 0);

    const class10Streams = queryKnowledgeRecords({
      stage: "class_10",
      keywords: ["biology", "mathematics"]
    });
    assert.ok(class10Streams.length >= 2);

    // Verify stale/invalid KB detection branches
    const brokenKb = validateKnowledgeBase([
      {
        ...VERIFIED_KNOWLEDGE_RECORDS[0],
        sourceUrl: "http://insecure.local",
        verifiedAt: "2020-01-01",
        expiresAt: "2021-01-01"
      },
      VERIFIED_KNOWLEDGE_RECORDS[0]
    ]);
    assert.equal(brokenKb.valid, false);
    assert.ok(brokenKb.staleRecordIds.length >= 1);

    const class10 = SYNTHETIC_TEST_ASSESSMENTS.class10Explorer;
    const ug = createDemoStudentTwin("engineering").assessment;

    const gsoc = CURATED_OPPORTUNITIES.find((o) => o.id === "opp-gsoc")!;
    const inspire = CURATED_OPPORTUNITIES.find((o) => o.id === "opp-inspire-dst")!;
    const dsourceUnknown = CURATED_OPPORTUNITIES.find(
      (o) => o.id === "opp-dsource-design-challenge"
    )!;
    const demoSample = CURATED_OPPORTUNITIES.find(
      (o) => o.id === "opp-demo-campus-ai-buildathon"
    )!;

    assert.equal(evaluateOpportunityEligibility(gsoc, class10).status, "ineligible");
    assert.equal(evaluateOpportunityEligibility(gsoc, ug).status, "eligible");
    assert.equal(evaluateOpportunityEligibility(inspire, class10).status, "eligible");
    assert.equal(evaluateOpportunityEligibility(dsourceUnknown, ug).status, "unknown");
    assert.equal(demoSample.recordKind, "demo_sample");

    const readiness = evaluateDeterministicOpportunityReadiness(
      class10,
      ["Algebra Fundamentals"],
      [inspire, gsoc]
    );
    assert.equal(readiness[inspire.id].sourceMode, "deterministic_offline");
    assert.equal(readiness[gsoc.id].readinessLevel, "stretch_goal");

    const twin = createDemoStudentTwin("class10");
    const examReply = generateDeterministicMentorReply(
      "My board exams are next month and I have less time",
      twin
    );
    assert.equal(examReply.specialistUsed, "plan_reviewer");
    assert.ok(examReply.suggestRoadmapRevisionReason);

    const oppReply = generateDeterministicMentorReply(
      "Which scholarship or science fair fits me?",
      twin
    );
    assert.equal(oppReply.specialistUsed, "opportunity_analyst");
  });

  it("9. isolates Digital Twin profiles, migrates v1->v2 competencies, and quarantines corrupted records safely", async () => {
    const demo = createDemoStudentTwin("class10");
    await saveDigitalTwin(demo);
    await setActiveProfileId(demo.profileId);
    assert.equal(await getActiveProfileId(), demo.profileId);

    const guest = createEmptyDigitalTwin("guest-2", "Guest Learner");
    guest.assessment.weeklyHoursAvailable = 14;
    await saveDigitalTwin(guest);

    const all = await listProfiles();
    assert.equal(all.length, 2);

    // Test v1 -> v2 competency migration
    const v1Like = {
      ...demo,
      schemaVersion: 1 as const,
      demonstratedCompetencies: [],
      assessment: {
        ...demo.assessment,
        existingSkills: [
          {
            name: "Data Observation",
            confidence: "intermediate" as const,
            verifiedByMilestone: true,
            evidenceMilestoneId: "ms-c10-1"
          }
        ]
      }
    };
    const migrated = migrateAndRecoverTwin(v1Like, demo.profileId);
    assert.equal(migrated.recoveredFromCorruption, false);
    assert.equal(migrated.twin.schemaVersion, 2);
    assert.equal(migrated.twin.demonstratedCompetencies.length, 1);
    assert.equal(migrated.twin.demonstratedCompetencies[0].skill, "Data Observation");

    // Test corrupted record salvage + quarantine preservation
    await injectRawRecordForTesting("corrupted-student", {
      profileId: "corrupted-student",
      displayName: "Salvaged Student",
      assessmentCompleted: true,
      assessment: demo.assessment,
      activeRoadmap: { broken: true, phases: "NOT_AN_ARRAY" }
    });

    const salvaged = await loadDigitalTwin("corrupted-student");
    assert.equal(salvaged.displayName, "Salvaged Student");
    assert.equal(salvaged.assessment.educationStage, "class_10");
    assert.equal(salvaged.progressEvents[0].type, "twin_recovered");
    assert.equal(await getQuarantineCount(), 1);
    assert.equal(CareerDigitalTwinSchema.safeParse(salvaged).success, true);

    await deleteProfileData("guest-2");
    assert.equal((await listProfiles()).length, 2);

    // Backward-compatible demo wrappers still function cleanly
    assert.ok(buildOfflineDemoRecommendations(demo.assessment).recommendations.length >= 3);
    assert.ok(buildOfflineDemoWeeklyPlan(demo).availableHoursBudget >= 0);
    assert.ok(
      buildOfflineDemoRevisionProposal(demo.activeRoadmap!, 4, "Test").proposedRoadmap
    );
    assert.ok(VERIFIED_KNOWLEDGE_RECORDS.length >= 10);
  });

  it("10. covers deterministic edge cases across Weekly Scheduler, Scenario Lab, and Knowledge Base domain queries", () => {
    // 0h weekly plan generation directly via buildDeterministicWeeklyPlan
    const pausedTwin = createEmptyDigitalTwin("paused-1", "Paused Student");
    pausedTwin.assessment.weeklyHoursAvailable = 0;
    const zeroPlan = buildDeterministicWeeklyPlan(pausedTwin);
    assert.equal(zeroPlan.isPaused, true);
    assert.equal(zeroPlan.allocatedHoursTotal, 0);

    // Weekly plan without an active roadmap falls back to exploratory sprint item
    const noRoadmapTwin = createEmptyDigitalTwin("no-rm-1", "Explorer");
    noRoadmapTwin.assessment.weeklyHoursAvailable = 4;
    noRoadmapTwin.assessment.unavailableDates = ["2026-12-10"];
    const expPlan = buildDeterministicWeeklyPlan(noRoadmapTwin);
    assert.equal(expPlan.isPaused, false);
    assert.ok(expPlan.items.length >= 1);
    assert.equal(expPlan.items[0].category, "exploration");

    // Scenario Lab: baseline unchanged, reduced hours (< baseline), and 0 remaining hours
    const baseTwin = createDemoStudentTwin("engineering");
    const unchangedSim = simulateCareerScenario(baseTwin, {
      weeklyHours: baseTwin.assessment.weeklyHoursAvailable,
      pauseWeeks: 0,
      budget: "free_only",
      alternativeCareerId: null,
      extraPrepHours: 0,
      extraPrepLabel: ""
    });
    assert.ok(unchangedSim.tradeOffs[0].includes("unchanged"));

    const reducedSim = simulateCareerScenario(baseTwin, {
      weeklyHours: 4,
      pauseWeeks: 0,
      budget: "moderate",
      alternativeCareerId: null,
      extraPrepHours: 0,
      extraPrepLabel: ""
    });
    assert.ok(
      (reducedSim.simulatedEstimatedWeeks ?? 0) >
        (reducedSim.baselineEstimatedWeeks ?? 0)
    );

    // Completed roadmap scenario (0 remaining hours -> 0 simulated weeks)
    const emptyTwin = createEmptyDigitalTwin("done-1", "Done");
    const zeroRemainingSim = simulateCareerScenario(emptyTwin, {
      weeklyHours: 6,
      pauseWeeks: 0,
      budget: "free_only",
      alternativeCareerId: null,
      extraPrepHours: 0,
      extraPrepLabel: ""
    });
    assert.equal(zeroRemainingSim.simulatedEstimatedWeeks, 0);

    // Knowledge Base domain filter + unmatched keyword filter
    const finRecords = queryKnowledgeRecords({ domain: "commerce_finance" });
    assert.equal(finRecords.length, 1);
    const noMatch = queryKnowledgeRecords({
      domain: "commerce_finance",
      keywords: ["quantum-astrophysics-xyz"]
    });
    assert.equal(noMatch.length, 0);

    // Verify all 10 career divisions generate 4 distinct DAG-valid phases across Class 10 & UG stages
    const allDomains = [
      "technology",
      "engineering",
      "healthcare_medicine",
      "commerce_finance",
      "business_management",
      "law_policy",
      "science_research",
      "design_creative",
      "arts_humanities",
      "vocational_skilled"
    ] as const;

    for (const dom of allDomains) {
      const ugRoadmap = generateDeterministicRoadmap(
        `Pathway in ${dom}`,
        baseTwin.assessment,
        dom
      );
      assert.equal(ugRoadmap.phases.length, 4, `Expected 4 UG phases for ${dom}`);
      assert.equal(validateRoadmapGraph(ugRoadmap).valid, true);
      // Verify Phase 3 capstone requires both parallel Phase 2 milestones
      assert.equal(
        ugRoadmap.phases[2].milestones[0].prerequisiteMilestoneIds.length,
        2
      );

      const c10Roadmap = generateDeterministicRoadmap(
        `Class 10 ${dom}`,
        SYNTHETIC_TEST_ASSESSMENTS.class10Explorer,
        dom
      );
      assert.equal(c10Roadmap.phases.length, 4, `Expected 4 Class 10 phases for ${dom}`);
      assert.equal(validateRoadmapGraph(c10Roadmap).valid, true);
    }
  });

  it("11. synthesises stage-adaptive Resumes from Digital Twin, syncs completed milestones, checks ATS readiness, and exports safely", async () => {
    const class10Twin = createDemoStudentTwin("class10");
    const c10Resume = buildResumeFromTwin(class10Twin);
    assert.equal(c10Resume.templateMode, "academic_scholarship_cv");
    assert.ok(c10Resume.educationEntries.length >= 1);

    let engTwin = createDemoStudentTwin("engineering");
    const initialResume = buildResumeFromTwin(engTwin);
    assert.equal(initialResume.templateMode, "ats_internship_resume");

    // Complete Milestone 1 in activeRoadmap and sync into Resume Proof-of-Work
    let rm = engTwin.activeRoadmap!;
    for (const t of rm.phases[0].milestones[0].tasks) {
      rm = toggleTaskCompletion(rm, t.id).updatedRoadmap;
    }
    engTwin = {
      ...engTwin,
      activeRoadmap: rm,
      demonstratedCompetencies: [
        {
          skill: "Python",
          milestoneId: rm.phases[0].milestones[0].id,
          milestoneTitle: rm.phases[0].milestones[0].title,
          verifiedAt: new Date().toISOString()
        }
      ]
    };

    const { updatedDraft, newlySyncedCount } = syncCompletedMilestonesIntoResume(
      initialResume,
      engTwin
    );
    assert.equal(newlySyncedCount, 1);
    assert.equal(updatedDraft.projectsAndProof[0].isVerifiedFromTwin, true);

    // Readiness check against GSoC + unsafe URL rejection
    const withTarget = {
      ...updatedDraft,
      targetOpportunityId: "opp-gsoc",
      portfolioOrGithubUrl: "http://insecure.example.com"
    };
    const reportBadLink = evaluateResumeReadiness(withTarget, engTwin);
    assert.equal(
      reportBadLink.completenessChecks.find((c) => c.id === "links_safe")?.passed,
      false
    );

    const safeDraft = {
      ...withTarget,
      portfolioOrGithubUrl: "https://github.com/Tanisha-1506/career-ops"
    };
    const reportGood = evaluateResumeReadiness(safeDraft, engTwin);
    assert.equal(
      reportGood.completenessChecks.find((c) => c.id === "links_safe")?.passed,
      true
    );
    assert.ok(reportGood.completenessScorePercent >= 70);

    const md = formatResumeAsMarkdown(safeDraft, engTwin);
    const txt = formatResumeAsPlainText(safeDraft, engTwin);
    assert.ok(md.includes("## Skills & Competencies"));
    assert.ok(md.includes("https://github.com/Tanisha-1506/career-ops"));
    assert.ok(txt.includes("SKILLS & COMPETENCIES"));

    // Verify Digital Twin IndexedDB/memory persistence preserves resumeDraft
    const saved = await saveDigitalTwin({ ...engTwin, resumeDraft: safeDraft });
    assert.equal(saved.resumeDraft?.templateMode, "ats_internship_resume");
  });
});
