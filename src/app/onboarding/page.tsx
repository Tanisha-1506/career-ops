"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Plus,
  Sparkles,
  Trash2
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useCareerOps } from "@/components/providers/career-ops-provider";
import {
  AssessmentData,
  EducationStage,
  LearningBudget,
  LearningStyle,
  SkillConfidence,
  SkillEntry
} from "@/types/career-ops";
import { STAGE_LABELS } from "@/lib/domain/career-engine";
import {
  buildOfflineDemoRecommendations,
  SYNTHETIC_TEST_ASSESSMENTS
} from "@/lib/domain/demo-profiles";

const INTEREST_SUGGESTIONS = [
  "Mathematics",
  "Technology",
  "Healthcare & Biology",
  "Commerce & Financial Markets",
  "Design & Visual Storytelling",
  "Law & Public Policy",
  "Scientific Research",
  "Business & Entrepreneurship",
  "Arts & Writing",
  "Hands-on Engineering / Trades"
];

const PREFERENCE_SUGGESTIONS = [
  "Undecided — want clarity",
  "High learning growth",
  "Practical social impact",
  "Financial stability",
  "Research & deep analysis",
  "Creative autonomy",
  "Remote / flexible work"
];

type FollowUpQuestion = { id: string; question: string; hint?: string };

export default function OnboardingPage() {
  const router = useRouter();
  const { twin, isHydrating, aiStatus, updateTwin, loadDemoProfile } = useCareerOps();

  const [displayName, setDisplayName] = useState("Explorer");
  const [stage, setStage] = useState<EducationStage>("undergraduate");
  const [subjectsInput, setSubjectsInput] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [customInterest, setCustomInterest] = useState("");
  const [skills, setSkills] = useState<SkillEntry[]>([]);
  const [skillName, setSkillName] = useState("");
  const [skillConf, setSkillConf] = useState<SkillConfidence>("beginner");
  const [strengthsInput, setStrengthsInput] = useState("");
  const [preferences, setPreferences] = useState<string[]>(["Undecided — want clarity"]);
  const [longTermGoals, setLongTermGoals] = useState("undecided");
  const [weeklyHours, setWeeklyHours] = useState(10);
  const [budget, setBudget] = useState<LearningBudget>("free_only");
  const [location, setLocation] = useState("");
  const [constraintsInput, setConstraintsInput] = useState("");
  const [learningStyle, setLearningStyle] = useState<LearningStyle>("project_based");

  const [followUpQuestions, setFollowUpQuestions] = useState<FollowUpQuestion[]>([]);
  const [followUpAnswers, setFollowUpAnswers] = useState<Record<string, string>>({});
  const [checkingFollowUp, setCheckingFollowUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [offerOfflineFallback, setOfferOfflineFallback] = useState(false);

  useEffect(() => {
    if (!twin) return;
    setDisplayName(twin.displayName);
    const a = twin.assessment;
    setStage(a.educationStage);
    setSubjectsInput(a.subjectsStudied.join(", "));
    setInterests(a.interests);
    setSkills(a.existingSkills);
    setStrengthsInput(a.strengths.join(", "));
    setPreferences(
      a.careerPreferences.length > 0 ? a.careerPreferences : ["Undecided — want clarity"]
    );
    setLongTermGoals(a.longTermGoals || "undecided");
    setWeeklyHours(a.weeklyHoursAvailable);
    setBudget(a.learningBudget);
    setLocation(a.location);
    setConstraintsInput(a.constraints.join("; "));
    setLearningStyle(a.preferredLearningStyle);
  }, [twin]);

  const assembleAssessment = (): AssessmentData => {
    const subjects = subjectsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const strengths = strengthsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const constraints = constraintsInput
      .split(";")
      .flatMap((c) => c.split(","))
      .map((s) => s.trim())
      .filter(Boolean);

    const existingQA = twin?.assessment.followUpQA ?? [];
    const newQA = followUpQuestions
      .map((q) => ({
        question: q.question,
        answer: (followUpAnswers[q.id] ?? "").trim()
      }))
      .filter((qa) => qa.answer.length > 0);

    // Avoid repeating questions
    const mergedMap = new Map<string, string>();
    for (const item of [...existingQA, ...newQA]) {
      mergedMap.set(item.question, item.answer);
    }

    return {
      educationStage: stage,
      subjectsStudied: subjects,
      interests,
      existingSkills: skills,
      strengths,
      careerPreferences: preferences,
      longTermGoals: longTermGoals.trim() || "undecided",
      weeklyHoursAvailable: Math.min(60, Math.max(1, Number(weeklyHours) || 10)),
      learningBudget: budget,
      location: location.trim(),
      constraints,
      preferredLearningStyle: learningStyle,
      followUpQA: Array.from(mergedMap.entries())
        .slice(0, 8)
        .map(([question, answer]) => ({ question, answer }))
    };
  };

  const toggleChip = (list: string[], setList: (v: string[]) => void, value: string) => {
    if (list.includes(value)) {
      setList(list.filter((i) => i !== value));
    } else {
      setList([...list, value]);
    }
  };

  const addSkill = () => {
    const clean = skillName.trim();
    if (!clean) return;
    if (skills.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      setSkillName("");
      return;
    }
    setSkills([...skills, { name: clean, confidence: skillConf }]);
    setSkillName("");
  };

  const loadPreset = (presetKey: "class10Explorer" | "nonTechHealthcareCommerce") => {
    const p = SYNTHETIC_TEST_ASSESSMENTS[presetKey];
    if (!p) return;
    setDisplayName(
      presetKey === "class10Explorer"
        ? "Meera (Class 10 Explorer)"
        : "Rohan (B.Com Finance & Policy)"
    );
    setStage(p.educationStage);
    setSubjectsInput(p.subjectsStudied.join(", "));
    setInterests(p.interests);
    setSkills(p.existingSkills);
    setStrengthsInput(p.strengths.join(", "));
    setPreferences(p.careerPreferences);
    setLongTermGoals(p.longTermGoals);
    setWeeklyHours(p.weeklyHoursAvailable);
    setBudget(p.learningBudget);
    setLocation(p.location);
    setConstraintsInput(p.constraints.join("; "));
    setLearningStyle(p.preferredLearningStyle);
  };

  const handleAskFollowUp = async () => {
    setErrorBanner(null);
    setCheckingFollowUp(true);
    try {
      const assessment = assembleAssessment();
      const res = await fetch("/api/ai/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "followup", assessment })
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorBanner(data.error || "Live AI follow-up unavailable.");
        setOfferOfflineFallback(true);
        return;
      }
      if (data.needsFollowUp && Array.isArray(data.questions) && data.questions.length > 0) {
        // Filter out already answered questions
        const answeredSet = new Set(
          (twin?.assessment.followUpQA ?? []).map((q) => q.question.toLowerCase())
        );
        const fresh = (data.questions as FollowUpQuestion[]).filter(
          (q) => !answeredSet.has(q.question.toLowerCase())
        );
        setFollowUpQuestions(fresh);
      } else {
        setFollowUpQuestions([]);
      }
    } catch {
      setErrorBanner("Network error reaching AI follow-up endpoint.");
      setOfferOfflineFallback(true);
    } finally {
      setCheckingFollowUp(false);
    }
  };

  const handleSubmitAssessment = async (useOfflineFallback = false) => {
    setErrorBanner(null);
    setSubmitting(true);
    const assessment = assembleAssessment();
    const now = new Date().toISOString();

    try {
      if (useOfflineFallback) {
        const offline = buildOfflineDemoRecommendations(assessment);
        await updateTwin((prev) => ({
          ...prev,
          displayName: displayName.trim() || prev.displayName,
          assessmentCompleted: true,
          assessment,
          recommendations: offline.recommendations,
          analystSummary: offline.analystSummary,
          progressEvents: [
            {
              id: `evt-${Date.now()}`,
              timestamp: now,
              type: "assessment_completed",
              summary: `Completed assessment (${STAGE_LABELS[assessment.educationStage]}) and generated ${offline.recommendations.length} pathways via Labelled Offline Demo Engine.`
            },
            ...prev.progressEvents
          ]
        }));
        router.push("/discover");
        return;
      }

      const res = await fetch("/api/ai/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "recommendations", assessment })
      });
      const data = await res.json();

      if (!res.ok) {
        setErrorBanner(
          data.error ||
            "Live Gemini API could not complete career discovery. You can configure GEMINI_API_KEY or continue with the explicitly labelled Offline Demo Engine."
        );
        setOfferOfflineFallback(true);
        // Still save the student's assessment inputs so zero work is lost!
        await updateTwin((prev) => ({
          ...prev,
          displayName: displayName.trim() || prev.displayName,
          assessmentCompleted: true,
          assessment
        }));
        return;
      }

      await updateTwin((prev) => ({
        ...prev,
        displayName: displayName.trim() || prev.displayName,
        assessmentCompleted: true,
        assessment,
        recommendations: data.recommendations,
        analystSummary: data.analystSummary,
        progressEvents: [
          {
            id: `evt-${Date.now()}`,
            timestamp: now,
            type: "assessment_completed",
            summary: `Completed assessment and generated ${data.recommendations.length} live Gemini career pathways (${data.modelUsed}).`
          },
          ...prev.progressEvents
        ]
      }));

      router.push("/discover");
    } catch {
      setErrorBanner("Failed to reach server endpoint. Your inputs were saved locally.");
      setOfferOfflineFallback(true);
    } finally {
      setSubmitting(false);
    }
  };

  if (isHydrating) {
    return (
      <AppShell>
        <div className="py-16 flex items-center justify-center text-muted text-sm gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading Digital Twin...
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Structured Career Discovery Assessment
            </h1>
            <p className="text-sm text-muted mt-1">
              Undecided or unknown answers are completely welcome. Only career-relevant context is collected and stored locally in your browser.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                await loadDemoProfile();
              }}
              className="px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-medium"
            >
              Fill 2nd-Yr Eng Demo
            </button>
            <button
              type="button"
              onClick={() => loadPreset("class10Explorer")}
              className="px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-medium"
            >
              Fill Class 10 Sample
            </button>
            <button
              type="button"
              onClick={() => loadPreset("nonTechHealthcareCommerce")}
              className="px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-medium"
            >
              Fill Commerce/Policy Sample
            </button>
          </div>
        </div>

        {(stage === "class_10" || stage === "intermediate") && (
          <div className="p-4 rounded-xl border border-accent/40 bg-accent-subtle text-xs leading-relaxed">
            <strong className="text-foreground">Exploratory Stage Mode Active:</strong>{" "}
            Because you selected <strong>{STAGE_LABELS[stage]}</strong>, Career Ops frames all recommendations as low-risk exploration and stream literacy rather than permanent life decisions.
          </div>
        )}

        {errorBanner && (
          <div className="p-4 rounded-xl border border-warning/40 bg-warning-subtle space-y-3">
            <div className="flex items-start gap-2.5 text-xs">
              <AlertCircle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-foreground">Live Gemini Notice</div>
                <p className="text-muted mt-0.5">{errorBanner}</p>
              </div>
            </div>
            {offerOfflineFallback && (
              <button
                type="button"
                onClick={() => handleSubmitAssessment(true)}
                disabled={submitting}
                className="px-4 py-2 rounded-lg bg-surface border border-border hover:bg-elevated text-xs font-medium"
              >
                Continue with Explicitly Labelled Offline Demo Engine →
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 p-6 rounded-xl border border-border bg-surface">
          <div>
            <label className="block text-xs font-medium mb-1.5" htmlFor="displayName">
              Profile Alias (No full legal name required)
            </label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g., Aarav"
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" htmlFor="stage">
              1. Current Educational / Career Stage
            </label>
            <select
              id="stage"
              value={stage}
              onChange={(e) => setStage(e.target.value as EducationStage)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            >
              {Object.entries(STAGE_LABELS).map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium mb-1.5" htmlFor="subjects">
              2. Subjects Studied (comma-separated, or leave blank if undecided)
            </label>
            <input
              id="subjects"
              type="text"
              value={subjectsInput}
              onChange={(e) => setSubjectsInput(e.target.value)}
              placeholder="e.g., Mathematics, Python, Physics, Economics, Biology, Design..."
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <span className="block text-xs font-medium mb-2">
              3. Interests Across Domains (select any or add your own)
            </span>
            <div className="flex flex-wrap gap-2">
              {INTEREST_SUGGESTIONS.map((item) => {
                const selected = interests.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleChip(interests, setInterests, item)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                      selected
                        ? "bg-accent text-accent-foreground border-accent"
                        : "bg-background text-muted border-border hover:text-foreground"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={customInterest}
                onChange={(e) => setCustomInterest(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    if (customInterest.trim()) {
                      toggleChip(interests, setInterests, customInterest.trim());
                      setCustomInterest("");
                    }
                  }
                }}
                placeholder="Add another interest..."
                className="flex-1 px-3 py-1.5 rounded-lg border border-border bg-background text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (customInterest.trim()) {
                    toggleChip(interests, setInterests, customInterest.trim());
                    setCustomInterest("");
                  }
                }}
                className="px-3 py-1.5 rounded-lg border border-border bg-elevated text-xs font-medium"
              >
                Add
              </button>
            </div>
          </div>

          <div className="md:col-span-2">
            <span className="block text-xs font-medium mb-1.5">
              4. Existing Skills & Self-Reported Confidence (optional)
            </span>
            <div className="flex flex-wrap sm:flex-nowrap gap-2">
              <input
                type="text"
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addSkill();
                  }
                }}
                placeholder="e.g., Python, Public Speaking, Accounting, Sketching..."
                className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-xs"
              />
              <select
                value={skillConf}
                onChange={(e) => setSkillConf(e.target.value as SkillConfidence)}
                aria-label="Skill confidence"
                className="px-3 py-2 rounded-lg border border-border bg-background text-xs"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
              <button
                type="button"
                onClick={addSkill}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-elevated hover:bg-border text-xs font-medium"
              >
                <Plus className="w-3.5 h-3.5" /> Add Skill
              </button>
            </div>
            {skills.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {skills.map((sk) => (
                  <span
                    key={sk.name}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-elevated text-xs"
                  >
                    <span className="font-medium">{sk.name}</span>
                    <span className="text-muted">({sk.confidence})</span>
                    <button
                      type="button"
                      aria-label={`Remove ${sk.name}`}
                      onClick={() => setSkills(skills.filter((s) => s.name !== sk.name))}
                      className="text-muted hover:text-danger"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" htmlFor="strengths">
              5. Self-Reported Strengths (comma-separated)
            </label>
            <input
              id="strengths"
              type="text"
              value={strengthsInput}
              onChange={(e) => setStrengthsInput(e.target.value)}
              placeholder="e.g., Logical reasoning, Empathy, Writing, Consistency"
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" htmlFor="location">
              6. Location (optional, for regional scholarships/events)
            </label>
            <input
              id="location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Hyderabad, India"
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            />
          </div>

          <div className="md:col-span-2">
            <span className="block text-xs font-medium mb-2">7. Career Preferences</span>
            <div className="flex flex-wrap gap-2">
              {PREFERENCE_SUGGESTIONS.map((pref) => {
                const selected = preferences.includes(pref);
                return (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => toggleChip(preferences, setPreferences, pref)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                      selected
                        ? "bg-accent text-accent-foreground border-accent"
                        : "bg-background text-muted border-border hover:text-foreground"
                    }`}
                  >
                    {pref}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium" htmlFor="goals">
                8. Long-Term Goals (or click &quot;Mark Undecided&quot;)
              </label>
              <button
                type="button"
                onClick={() => setLongTermGoals("undecided")}
                className="text-xs text-accent hover:underline"
              >
                Mark Undecided
              </button>
            </div>
            <textarea
              id="goals"
              rows={2}
              value={longTermGoals}
              onChange={(e) => setLongTermGoals(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" htmlFor="hours">
              9. Weekly Learning Time Available: <strong>{weeklyHours} hrs/week</strong>
            </label>
            <input
              id="hours"
              type="range"
              min={2}
              max={40}
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(Number(e.target.value))}
              className="w-full accent-[#8B5CF6]"
            />
            <div className="flex justify-between text-[11px] text-muted mt-1">
              <span>2h (Exam weeks)</span>
              <span>10h (Balanced)</span>
              <span>25h+ (Intensive)</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" htmlFor="budget">
              10. Learning Budget
            </label>
            <select
              id="budget"
              value={budget}
              onChange={(e) => setBudget(e.target.value as LearningBudget)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            >
              <option value="free_only">Free tools & resources only (₹0)</option>
              <option value="low_under_2000_inr">Low budget (under ₹2,000)</option>
              <option value="moderate">Moderate budget</option>
              <option value="flexible">Flexible</option>
              <option value="undecided">Undecided / Unknown</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" htmlFor="style">
              11. Preferred Learning Style
            </label>
            <select
              id="style"
              value={learningStyle}
              onChange={(e) => setLearningStyle(e.target.value as LearningStyle)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            >
              <option value="project_based">Hands-on projects & building</option>
              <option value="structured_courses">Structured syllabus / courses</option>
              <option value="video_visual">Visual & video walkthroughs</option>
              <option value="reading_documentation">Official docs, books & articles</option>
              <option value="mixed">Mixed</option>
              <option value="undecided">Undecided</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5" htmlFor="constraints">
              12. Key Constraints (semicolon or comma separated)
            </label>
            <input
              id="constraints"
              type="text"
              value={constraintsInput}
              onChange={(e) => setConstraintsInput(e.target.value)}
              placeholder="e.g., No portfolio yet; Semester exams in May; Free resources only"
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-sm"
            />
          </div>
        </div>

        {/* Optional Conversational AI Follow-up Section */}
        <div className="p-5 rounded-xl border border-border bg-surface space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-accent" />
                Optional AI Clarification Check
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Let the Career Analyst check if 1–2 brief follow-up questions would sharpen your recommendations before generating pathways.
              </p>
            </div>
            {aiStatus.verifiedLive && (
              <button
                type="button"
                onClick={handleAskFollowUp}
                disabled={checkingFollowUp}
                className="px-3.5 py-2 rounded-lg border border-border bg-elevated hover:bg-border text-xs font-medium shrink-0"
              >
                {checkingFollowUp ? "Checking..." : "Check Follow-Up Questions"}
              </button>
            )}
          </div>

          {followUpQuestions.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-border">
              {followUpQuestions.map((q) => (
                <div key={q.id}>
                  <label className="block text-xs font-medium mb-1">{q.question}</label>
                  {q.hint && <p className="text-[11px] text-muted mb-1.5">{q.hint}</p>}
                  <input
                    type="text"
                    value={followUpAnswers[q.id] ?? ""}
                    onChange={(e) =>
                      setFollowUpAnswers({ ...followUpAnswers, [q.id]: e.target.value })
                    }
                    placeholder="Your answer (or leave blank if unsure)..."
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Submit Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-muted flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-success" />
            <span>Saves directly to your Career Digital Twin.</span>
          </div>

          <div className="flex flex-wrap gap-3">
            {!aiStatus.verifiedLive && (
              <button
                type="button"
                onClick={() => handleSubmitAssessment(true)}
                disabled={submitting}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-border bg-surface hover:bg-elevated text-sm font-medium"
              >
                Generate via Labelled Offline Demo Engine
              </button>
            )}

            <button
              type="button"
              onClick={() => handleSubmitAssessment(false)}
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-accent text-accent-foreground text-sm font-medium hover:opacity-95 disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Generating Career Pathways...
                </>
              ) : (
                <>
                  Generate Career Pathways (Live Gemini)
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
