"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Plus,
  Sparkles,
  Trash2
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useForge } from "@/components/providers/forge-provider";
import {
  AssessmentData,
  EducationStage,
  LearningBudget,
  LearningStyle,
  SkillConfidence,
  SkillEntry
} from "@/types/forge";
import { STAGE_LABELS } from "@/lib/domain/career-engine";
import { generateDeterministicRecommendations } from "@/lib/domain/intelligence";
import { SYNTHETIC_TEST_ASSESSMENTS } from "@/lib/domain/demo-profiles";

const INTEREST_SUGGESTIONS = [
  "Biology & Human Health",
  "Mathematics",
  "Technology & Computing",
  "Commerce & Financial Markets",
  "Visual Storytelling & Design",
  "Law & Public Policy",
  "Scientific Research",
  "Business & Entrepreneurship",
  "Arts & Writing",
  "Hands-on Engineering / Trades"
];

const PREFERENCE_SUGGESTIONS = [
  "Undecided — want stream/career clarity",
  "Keep multiple strong options open",
  "Practical social impact",
  "High learning growth",
  "Financial stability",
  "Research & deep analysis",
  "Creative autonomy"
];

const STEPS = [
  { id: 1, title: "Stage & Alias", desc: "Where you are right now" },
  { id: 2, title: "Subjects & Curiosity", desc: "What you study & enjoy" },
  { id: 3, title: "Skills & Goals", desc: "Strengths & open questions" },
  { id: 4, title: "Schedule & Budget", desc: "Realistic pace & exam windows" }
];

type FollowUpQuestion = { id: string; question: string; hint?: string };

export default function OnboardingPage() {
  const router = useRouter();
  const { twin, isHydrating, aiStatus, updateTwin, loadDemoProfile } = useForge();

  const [step, setStep] = useState(1);
  const [displayName, setDisplayName] = useState("Explorer");
  const [stage, setStage] = useState<EducationStage>("class_10");
  const [subjectsInput, setSubjectsInput] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [customInterest, setCustomInterest] = useState("");
  const [skills, setSkills] = useState<SkillEntry[]>([]);
  const [skillName, setSkillName] = useState("");
  const [skillConf, setSkillConf] = useState<SkillConfidence>("beginner");
  const [strengthsInput, setStrengthsInput] = useState("");
  const [preferences, setPreferences] = useState<string[]>([
    "Undecided — want stream/career clarity"
  ]);
  const [longTermGoals, setLongTermGoals] = useState("undecided");
  const [weeklyHours, setWeeklyHours] = useState(6);
  const [budget, setBudget] = useState<LearningBudget>("free_only");
  const [location, setLocation] = useState("");
  const [constraintsInput, setConstraintsInput] = useState("");
  const [unavailableInput, setUnavailableInput] = useState("");
  const [learningStyle, setLearningStyle] = useState<LearningStyle>("mixed");

  const [followUpQuestions, setFollowUpQuestions] = useState<FollowUpQuestion[]>([]);
  const [followUpAnswers, setFollowUpAnswers] = useState<Record<string, string>>({});
  const [checkingFollowUp, setCheckingFollowUp] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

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
      a.careerPreferences.length > 0
        ? a.careerPreferences
        : ["Undecided — want stream/career clarity"]
    );
    setLongTermGoals(a.longTermGoals || "undecided");
    setWeeklyHours(a.weeklyHoursAvailable);
    setBudget(a.learningBudget);
    setLocation(a.location);
    setConstraintsInput(a.constraints.join("; "));
    setUnavailableInput((a.unavailableDates ?? []).join(", "));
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
      .map((s) => s.trim())
      .filter(Boolean);
    const unavailableDates = unavailableInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const existingQA = twin?.assessment.followUpQA ?? [];
    const newQA = followUpQuestions
      .map((q) => ({
        question: q.question,
        answer: (followUpAnswers[q.id] ?? "").trim()
      }))
      .filter((qa) => qa.answer.length > 0);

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
      weeklyHoursAvailable: Math.min(60, Math.max(0, Number(weeklyHours))),
      learningBudget: budget,
      location: location.trim(),
      constraints,
      preferredLearningStyle: learningStyle,
      unavailableDates,
      followUpQA: Array.from(mergedMap.entries())
        .slice(0, 8)
        .map(([question, answer]) => ({ question, answer }))
    };
  };

  const handleSaveDraft = async () => {
    const assessment = assembleAssessment();
    await updateTwin((prev) => ({
      ...prev,
      displayName: displayName.trim() || prev.displayName,
      assessment
    }));
    setSavedNotice("Progress saved locally — you can resume anytime.");
  };

  const toggleChip = (
    list: string[],
    setList: (v: string[]) => void,
    value: string
  ) => {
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

  const loadPreset = async (
    presetKey: "class10" | "secondYearEngineering" | "nonTechHealthcareCommerce"
  ) => {
    if (presetKey === "class10") {
      await loadDemoProfile("class10");
      return;
    }
    const p = SYNTHETIC_TEST_ASSESSMENTS[presetKey];
    if (!p) return;
    setDisplayName(
      presetKey === "secondYearEngineering"
        ? "Aarav (2nd-Yr Engineering)"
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
        return;
      }
      if (data.needsFollowUp && Array.isArray(data.questions)) {
        const answeredSet = new Set(
          (twin?.assessment.followUpQA ?? []).map((q) => q.question.toLowerCase())
        );
        setFollowUpQuestions(
          (data.questions as FollowUpQuestion[]).filter(
            (q) => !answeredSet.has(q.question.toLowerCase())
          )
        );
      } else {
        setFollowUpQuestions([]);
      }
    } catch {
      setErrorBanner("Network error reaching AI follow-up endpoint.");
    } finally {
      setCheckingFollowUp(false);
    }
  };

  const handleSubmitAssessment = async (useDeterministicOffline = false) => {
    setErrorBanner(null);
    setSubmitting(true);
    const assessment = assembleAssessment();
    const now = new Date().toISOString();

    try {
      if (useDeterministicOffline || !aiStatus.verifiedLive) {
        const det = generateDeterministicRecommendations(assessment);
        await updateTwin((prev) => ({
          ...prev,
          displayName: displayName.trim() || prev.displayName,
          assessmentCompleted: true,
          assessment,
          recommendations: det.recommendations,
          analystSummary: det.analystSummary,
          progressEvents: [
            {
              id: `evt-${Date.now()}`,
              timestamp: now,
              type: "assessment_completed",
              summary: `Completed assessment (${STAGE_LABELS[assessment.educationStage]}) and generated ${det.recommendations.length} pathways via Deterministic Knowledge Engine.`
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
          `${data.error || "Live Gemini unavailable."} Click "Generate via Deterministic Knowledge Engine" to continue without losing any inputs.`
        );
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
            summary: `Completed assessment and generated ${data.recommendations.length} live Gemini pathways (${data.modelUsed}).`
          },
          ...prev.progressEvents
        ]
      }));

      router.push("/discover");
    } catch {
      setErrorBanner("Failed to reach server endpoint. Your inputs were saved locally.");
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

  const isEarlyStage = stage === "class_10" || stage === "intermediate";

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Progressive Career & Stream Assessment
            </h1>
            <p className="text-sm text-muted mt-1">
              Undecided answers are welcome. Every field explains why it helps and stays private in your browser.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => loadPreset("class10")}
              className="px-3 py-1.5 rounded-lg bg-elevated hover:bg-border text-accent text-xs font-semibold"
            >
              Load Class 10 Persona
            </button>
            <button
              type="button"
              onClick={() => loadPreset("secondYearEngineering")}
              className="px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-medium"
            >
              Load 2nd-Yr Eng
            </button>
            <button
              type="button"
              onClick={() => loadPreset("nonTechHealthcareCommerce")}
              className="px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-medium"
            >
              Load Commerce/Policy
            </button>
          </div>
        </div>

        {/* Accessible Step Indicator */}
        <nav aria-label="Assessment Steps" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STEPS.map((s) => {
            const active = step === s.id;
            const done = step > s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStep(s.id)}
                aria-current={active ? "step" : undefined}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  active
                    ? "border-accent bg-accent text-accent-foreground"
                    : done
                    ? "border-secondary/40 bg-elevated text-foreground"
                    : "border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                <div className="text-xs font-bold">
                  Step {s.id}: {s.title}
                </div>
                <div
                  className={`text-[11px] mt-0.5 ${
                    active ? "text-accent-foreground/85" : "text-muted"
                  }`}
                >
                  {s.desc}
                </div>
              </button>
            );
          })}
        </nav>

        {isEarlyStage && (
          <div className="p-4 rounded-xl border border-secondary/40 bg-elevated text-xs leading-relaxed">
            <strong className="text-accent">Class 10 / Secondary Exploration Mode:</strong>{" "}
            Recommendations will compare broad streams (MPC, BiPC, Commerce, Design/Humanities, Vocational) as low-risk exploration—never locking you into a permanent adult job title.
          </div>
        )}

        {savedNotice && (
          <div
            role="status"
            aria-live="polite"
            className="p-3 rounded-lg bg-success-subtle text-success text-xs font-medium flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            {savedNotice}
          </div>
        )}

        {errorBanner && (
          <div
            role="alert"
            className="p-4 rounded-xl border border-warning/40 bg-warning-subtle space-y-3 text-xs"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-warning shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="font-semibold text-foreground">Service Notice</div>
                <p className="text-muted mt-0.5">{errorBanner}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => handleSubmitAssessment(true)}
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-accent text-accent-foreground font-semibold"
            >
              Generate via Deterministic Knowledge Engine →
            </button>
          </div>
        )}

        {/* Step Content Card */}
        <div className="p-5 sm:p-6 rounded-xl border border-border bg-surface space-y-5">
          {step === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="displayName">
                  First Name or Nickname (Privacy-first — no full name needed)
                </label>
                <p className="text-[11px] text-muted mb-2">
                  Used only to label your local Career Digital Twin in this browser.
                </p>
                <input
                  id="displayName"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g., Ananya"
                  className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="stage">
                  Current Educational Stage
                </label>
                <p className="text-[11px] text-muted mb-2">
                  Adapts eligibility filters and exploratory vs. specialisation depth.
                </p>
                <select
                  id="stage"
                  value={stage}
                  onChange={(e) => setStage(e.target.value as EducationStage)}
                  className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm"
                >
                  {Object.entries(STAGE_LABELS).map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold mb-1" htmlFor="location">
                  City / State / Country (Optional)
                </label>
                <p className="text-[11px] text-muted mb-2">
                  Used only to check regional scholarships and exhibitions (e.g., India / Hyderabad).
                </p>
                <input
                  id="location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Hyderabad, India"
                  className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm"
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-semibold mb-1" htmlFor="subjects">
                  {isEarlyStage
                    ? "School Subjects You Enjoy Most (comma-separated)"
                    : "Subjects Studied / Major Coursework (comma-separated)"}
                </label>
                <p className="text-[11px] text-muted mb-2">
                  Helps check subject prerequisites across Science, Commerce, Design, and Technical streams.
                </p>
                <input
                  id="subjects"
                  type="text"
                  value={subjectsInput}
                  onChange={(e) => setSubjectsInput(e.target.value)}
                  placeholder="e.g., Mathematics, Biology, Social Studies, Drawing, Python..."
                  className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm"
                />
              </div>

              <fieldset>
                <legend className="text-xs font-semibold mb-2">
                  Areas of Curiosity (toggle any that sound interesting)
                </legend>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_SUGGESTIONS.map((item) => {
                    const selected = interests.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleChip(interests, setInterests, item)}
                        className={`px-3 py-2 rounded-full text-xs font-medium border transition-colors ${
                          selected
                            ? "bg-accent text-accent-foreground border-accent"
                            : "bg-elevated/60 text-foreground border-border hover:bg-elevated"
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    aria-label="Custom interest"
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
                    placeholder="Add another curiosity..."
                    className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (customInterest.trim()) {
                        toggleChip(interests, setInterests, customInterest.trim());
                        setCustomInterest("");
                      }
                    }}
                    className="px-3.5 py-2 rounded-lg bg-elevated hover:bg-border text-xs font-semibold"
                  >
                    Add
                  </button>
                </div>
              </fieldset>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <span className="block text-xs font-semibold mb-1">
                  Existing Hobbies or Skills (Optional — stored separately from milestone-verified skills)
                </span>
                <div className="flex flex-wrap sm:flex-nowrap gap-2 mt-2">
                  <input
                    type="text"
                    aria-label="Skill or hobby name"
                    value={skillName}
                    onChange={(e) => setSkillName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addSkill();
                      }
                    }}
                    placeholder="e.g., Sketching, Class 10 Math, Debate, Spreadsheets, Python..."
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
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-elevated hover:bg-border text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add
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
                          className="text-muted hover:text-danger p-0.5"
                        >
                          <Trash2 className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" htmlFor="strengths">
                  Natural Strengths (comma-separated)
                </label>
                <input
                  id="strengths"
                  type="text"
                  value={strengthsInput}
                  onChange={(e) => setStrengthsInput(e.target.value)}
                  placeholder="e.g., Curiosity, Observation, Logical puzzles, Clear writing"
                  className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm"
                />
              </div>

              <fieldset>
                <legend className="text-xs font-semibold mb-2">
                  What Matters Most to You?
                </legend>
                <div className="flex flex-wrap gap-2">
                  {PREFERENCE_SUGGESTIONS.map((pref) => {
                    const selected = preferences.includes(pref);
                    return (
                      <button
                        key={pref}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => toggleChip(preferences, setPreferences, pref)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                          selected
                            ? "bg-accent text-accent-foreground border-accent"
                            : "bg-elevated/60 text-foreground border-border hover:bg-elevated"
                        }`}
                      >
                        {pref}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold" htmlFor="goals">
                    Current Goal or Question (or click &quot;Mark Undecided&quot;)
                  </label>
                  <button
                    type="button"
                    onClick={() => setLongTermGoals("undecided")}
                    className="text-xs font-semibold text-accent hover:underline"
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
            </div>
          )}

          {step === 4 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold mb-1.5" htmlFor="hours">
                  Weekly Exploration / Study Hours:{" "}
                  <strong className="text-accent">
                    {weeklyHours} hrs/week {weeklyHours === 0 ? "(Exam Pause)" : ""}
                  </strong>
                </label>
                <input
                  id="hours"
                  type="range"
                  min={0}
                  max={35}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className="w-full accent-[#2B4C7E]"
                />
                <div className="flex justify-between text-[11px] text-muted mt-1">
                  <span>0h (Pause)</span>
                  <span>6h (Class 10 Safe)</span>
                  <span>15h+</span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" htmlFor="budget">
                  Learning Budget
                </label>
                <select
                  id="budget"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value as LearningBudget)}
                  className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm"
                >
                  <option value="free_only">Free resources only (₹0)</option>
                  <option value="low_under_2000_inr">Low budget (under ₹2,000)</option>
                  <option value="moderate">Moderate budget</option>
                  <option value="flexible">Flexible</option>
                  <option value="undecided">Undecided</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" htmlFor="style">
                  Preferred Learning Style
                </label>
                <select
                  id="style"
                  value={learningStyle}
                  onChange={(e) => setLearningStyle(e.target.value as LearningStyle)}
                  className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm"
                >
                  <option value="mixed">Mixed (Visual + Hands-on)</option>
                  <option value="project_based">Hands-on mini-projects</option>
                  <option value="video_visual">Visual & diagrams</option>
                  <option value="structured_courses">Structured textbook / syllabus</option>
                  <option value="reading_documentation">Reading official guides</option>
                  <option value="undecided">Undecided</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5" htmlFor="unavailable">
                  Exam / Unavailable Dates (Optional YYYY-MM-DD, comma-separated)
                </label>
                <input
                  id="unavailable"
                  type="text"
                  value={unavailableInput}
                  onChange={(e) => setUnavailableInput(e.target.value)}
                  placeholder="e.g., 2026-12-10, 2026-12-11"
                  className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold mb-1.5" htmlFor="constraints">
                  Important Constraints (semicolon-separated)
                </label>
                <input
                  id="constraints"
                  type="text"
                  value={constraintsInput}
                  onChange={(e) => setConstraintsInput(e.target.value)}
                  placeholder="e.g., Class 10 board exams in March; Free NCERT/official resources only"
                  className="w-full px-3 py-2.5 rounded-lg border border-border bg-background text-sm"
                />
              </div>

              {aiStatus.verifiedLive && (
                <div className="md:col-span-2 p-4 rounded-xl bg-elevated/60 border border-border space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs">
                      <span className="font-semibold flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-accent" aria-hidden="true" />
                        Optional AI Clarification Check
                      </span>
                      <p className="text-muted mt-0.5">
                        Check if 1–2 non-repetitive follow-up questions would sharpen your recommendations.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAskFollowUp}
                      disabled={checkingFollowUp}
                      className="px-3.5 py-2 rounded-lg bg-surface border border-border text-xs font-semibold"
                    >
                      {checkingFollowUp ? "Checking..." : "Check Follow-Ups"}
                    </button>
                  </div>

                  {followUpQuestions.map((q) => (
                    <div key={q.id}>
                      <label
                        htmlFor={`followup-${q.id}`}
                        className="block text-xs font-semibold mb-1"
                      >
                        {q.question}
                      </label>
                      <input
                        id={`followup-${q.id}`}
                        type="text"
                        value={followUpAnswers[q.id] ?? ""}
                        onChange={(e) =>
                          setFollowUpAnswers({ ...followUpAnswers, [q.id]: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-border bg-surface text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Step Navigation Bar */}
          <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.max(1, s - 1))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-background hover:bg-elevated text-xs font-semibold"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Previous
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveDraft}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold text-accent hover:bg-elevated"
              >
                Save Progress
              </button>
            </div>

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(4, s + 1))}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-accent text-accent-foreground text-xs font-semibold"
              >
                Next Step <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                {aiStatus.verifiedLive && (
                  <button
                    type="button"
                    onClick={() => handleSubmitAssessment(true)}
                    disabled={submitting}
                    className="px-4 py-2.5 rounded-lg border border-border bg-elevated hover:bg-border text-xs font-semibold"
                  >
                    Run Deterministic Engine Only
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleSubmitAssessment(!aiStatus.verifiedLive)}
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-cta text-cta-foreground text-sm font-semibold hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Evaluating Pathways...
                    </>
                  ) : aiStatus.verifiedLive ? (
                    <>
                      Explore Career Pathways (Live Gemini)
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  ) : (
                    <>
                      Explore Stream & Career Pathways
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
