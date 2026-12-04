"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Award,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileText,
  Loader2,
  Plus,
  Printer,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useForge } from "@/components/providers/forge-provider";
import { migrateAndRecoverTwin } from "@/lib/db/twin-store";
import { STAGE_LABELS } from "@/lib/domain/career-engine";
import { CURATED_OPPORTUNITIES } from "@/lib/domain/opportunities-catalog";
import {
  buildResumeFromTwin,
  evaluateResumeReadiness,
  formatResumeAsMarkdown,
  formatResumeAsPlainText,
  getActiveRoadmapCoursework,
  RESUME_TEMPLATE_LABELS,
  syncCompletedMilestonesIntoResume
} from "@/lib/domain/resume-builder";
import { isSafeExternalUrl } from "@/lib/security/guardrails";
import {
  EducationStage,
  ResumeDraft,
  ResumeTemplateMode,
  SkillConfidence
} from "@/types/forge";

export default function ProfilePage() {
  const { twin, isHydrating, updateTwin, replaceTwin } = useForge();

  const [activeTab, setActiveTab] = useState<"inspector" | "resume">("inspector");
  const [displayName, setDisplayName] = useState("");
  const [stage, setStage] = useState<EducationStage>("class_10");
  const [weeklyHours, setWeeklyHours] = useState(6);
  const [location, setLocation] = useState("");
  const [goals, setGoals] = useState("");
  const [newSkill, setNewSkill] = useState("");
  const [newSkillConf, setNewSkillConf] = useState<SkillConfidence>("beginner");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Resume Builder state
  const [resumeDraft, setResumeDraft] = useState<ResumeDraft | null>(null);
  const [newEduInst, setNewEduInst] = useState("");
  const [newEduCred, setNewEduCred] = useState("");
  const [newEduYear, setNewEduYear] = useState("");
  const [newEduScore, setNewEduScore] = useState("");

  const [newProjTitle, setNewProjTitle] = useState("");
  const [newProjSub, setNewProjSub] = useState("");
  const [newProjPeriod, setNewProjPeriod] = useState("");
  const [newProjLink, setNewProjLink] = useState("");
  const [newProjBulletsText, setNewProjBulletsText] = useState("");

  const [newAchievement, setNewAchievement] = useState("");
  const loadedProfileIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash === "#resume") {
      setActiveTab("resume");
    }
  }, []);

  useEffect(() => {
    if (!twin) return;
    setDisplayName(twin.displayName);
    setStage(twin.assessment.educationStage);
    setWeeklyHours(twin.assessment.weeklyHoursAvailable);
    setLocation(twin.assessment.location);
    setGoals(twin.assessment.longTermGoals);

    if (loadedProfileIdRef.current !== twin.profileId || !resumeDraft) {
      loadedProfileIdRef.current = twin.profileId;
      setResumeDraft(twin.resumeDraft ?? buildResumeFromTwin(twin));
    }
  }, [twin, resumeDraft]);

  if (isHydrating || !twin || !resumeDraft) {
    return (
      <AppShell>
        <div className="py-16 flex items-center justify-center text-muted text-sm gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading Career Digital Twin...
        </div>
      </AppShell>
    );
  }

  const handleSaveProfileEdits = async () => {
    const now = new Date().toISOString();
    await updateTwin((prev) => ({
      ...prev,
      displayName: displayName.trim() || prev.displayName,
      assessment: {
        ...prev.assessment,
        educationStage: stage,
        weeklyHoursAvailable: Math.min(60, Math.max(0, Number(weeklyHours))),
        location: location.trim(),
        longTermGoals: goals.trim() || "undecided"
      },
      progressEvents: [
        {
          id: `evt-edit-${Date.now()}`,
          timestamp: now,
          type: "constraints_updated",
          summary: `Updated Digital Twin profile (${weeklyHours}h/wk, ${STAGE_LABELS[stage]}).`
        },
        ...prev.progressEvents
      ]
    }));
    setStatusMsg("Profile corrections saved to local IndexedDB.");
  };

  const handleAddSkill = async () => {
    const clean = newSkill.trim();
    if (!clean) return;
    await updateTwin((prev) => {
      const exists = prev.assessment.existingSkills.some(
        (s) => s.name.toLowerCase() === clean.toLowerCase()
      );
      if (exists) return prev;
      return {
        ...prev,
        assessment: {
          ...prev.assessment,
          existingSkills: [
            ...prev.assessment.existingSkills,
            { name: clean, confidence: newSkillConf }
          ]
        }
      };
    });
    setNewSkill("");
    setStatusMsg(`Added self-reported skill "${clean}".`);
  };

  const handleRemoveSkill = async (name: string) => {
    await updateTwin((prev) => ({
      ...prev,
      assessment: {
        ...prev.assessment,
        existingSkills: prev.assessment.existingSkills.filter((s) => s.name !== name)
      }
    }));
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(twin, null, 2)], {
      type: "application/json"
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `forge-twin-${twin.profileId}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const raw = JSON.parse(text);
      const { twin: migrated, recoveredFromCorruption } = migrateAndRecoverTwin(
        raw,
        twin.profileId
      );
      loadedProfileIdRef.current = null;
      await replaceTwin(migrated);
      setStatusMsg(
        recoveredFromCorruption
          ? "Imported file had partial corruption — salvaged valid fields safely."
          : "Successfully imported and validated Career Digital Twin v2 snapshot."
      );
    } catch {
      setStatusMsg("Import rejected: Invalid JSON file.");
    }
  };

  // --- Resume Builder Handlers ---
  const persistResumeToTwin = async (nextDraft: ResumeDraft, note: string) => {
    const stamped: ResumeDraft = {
      ...nextDraft,
      updatedAt: new Date().toISOString()
    };
    setResumeDraft(stamped);
    await updateTwin((prev) => ({
      ...prev,
      resumeDraft: stamped,
      progressEvents: [
        {
          id: `evt-resume-${Date.now()}`,
          timestamp: stamped.updatedAt,
          type: "resume_updated",
          summary: note
        },
        ...prev.progressEvents
      ]
    }));
    setStatusMsg(note);
  };

  const handleSyncMilestones = async () => {
    const { updatedDraft, newlySyncedCount } = syncCompletedMilestonesIntoResume(
      resumeDraft,
      twin
    );
    await persistResumeToTwin(
      updatedDraft,
      newlySyncedCount > 0
        ? `Synced ${newlySyncedCount} newly completed roadmap milestone(s) into Resume Proof-of-Work.`
        : "Resume is already synced with all completed roadmap milestones."
    );
  };

  const handleResetResumeFromTwin = async () => {
    const fresh = buildResumeFromTwin(twin);
    await persistResumeToTwin(
      fresh,
      "Regenerated Resume / CV draft from current Digital Twin state."
    );
  };

  const handleAddEducation = () => {
    if (newEduInst.trim().length < 2 || newEduCred.trim().length < 2) return;
    setResumeDraft({
      ...resumeDraft,
      educationEntries: [
        ...resumeDraft.educationEntries,
        {
          id: `edu-${Date.now()}`,
          institution: newEduInst.trim(),
          credential: newEduCred.trim(),
          year: newEduYear.trim() || `${new Date().getFullYear()}`,
          scoreNote: newEduScore.trim()
        }
      ]
    });
    setNewEduInst("");
    setNewEduCred("");
    setNewEduYear("");
    setNewEduScore("");
  };

  const handleAddProject = () => {
    const bullets = newProjBulletsText
      .split(/\r?\n/)
      .map((b) => b.replace(/^[-•*]\s*/, "").trim())
      .filter((b) => b.length >= 3)
      .slice(0, 5);
    if (newProjTitle.trim().length < 2 || bullets.length === 0) return;

    setResumeDraft({
      ...resumeDraft,
      projectsAndProof: [
        ...resumeDraft.projectsAndProof,
        {
          id: `proj-${Date.now()}`,
          title: newProjTitle.trim(),
          subtitle: newProjSub.trim() || "Independent Project / Case Study",
          period: newProjPeriod.trim() || `${new Date().getFullYear()}`,
          linkUrl: newProjLink.trim(),
          bullets,
          isVerifiedFromTwin: false
        }
      ].slice(0, 10)
    });
    setNewProjTitle("");
    setNewProjSub("");
    setNewProjPeriod("");
    setNewProjLink("");
    setNewProjBulletsText("");
  };

  const handleAddAchievement = () => {
    const clean = newAchievement.trim();
    if (clean.length < 3) return;
    setResumeDraft({
      ...resumeDraft,
      achievements: [...resumeDraft.achievements, clean].slice(0, 10)
    });
    setNewAchievement("");
  };

  const handleDownloadResumeFile = (ext: "md" | "txt") => {
    const content =
      ext === "md"
        ? formatResumeAsMarkdown(resumeDraft, twin)
        : formatResumeAsPlainText(resumeDraft, twin);
    const mime = ext === "md" ? "text/markdown;charset=utf-8" : "text/plain;charset=utf-8";
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `forge-resume-${twin.profileId}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg(`Downloaded forge-resume-${twin.profileId}.${ext}`);
  };

  const handleCopyPlainText = async () => {
    const txt = formatResumeAsPlainText(resumeDraft, twin);
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(txt);
      setStatusMsg("Copied ATS plain-text resume to clipboard.");
    }
  };

  const handlePrintPdf = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const readiness = evaluateResumeReadiness(resumeDraft, twin);
  const activeCoursework = resumeDraft.includeInProgressRoadmap
    ? getActiveRoadmapCoursework(twin)
    : [];

  return (
    <AppShell>
      <div className="space-y-6 max-w-6xl">
        {/* Top Header & Tab Bar (Hidden in Print) */}
        <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Career Digital Twin & Resume Studio
            </h1>
            <p className="text-sm text-muted mt-1">
              Inspect your persistent Forge profile or generate a truthful, milestone-backed Resume / Academic CV.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" /> Export Twin JSON
            </button>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" /> Import Twin JSON
              <input
                type="file"
                accept="application/json"
                onChange={handleImportJson}
                aria-label="Import Digital Twin JSON file"
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Accessible Mode Tabs */}
        <div
          role="tablist"
          aria-label="Digital Twin Workspace Views"
          className="no-print flex flex-wrap gap-2 border-b border-border pb-3"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "inspector"}
            onClick={() => setActiveTab("inspector")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              activeTab === "inspector"
                ? "bg-accent text-accent-foreground"
                : "bg-surface border border-border text-foreground hover:bg-elevated"
            }`}
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            Digital Twin Inspector
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "resume"}
            onClick={() => setActiveTab("resume")}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              activeTab === "resume"
                ? "bg-cta text-cta-foreground shadow-sm"
                : "bg-surface border border-border text-foreground hover:bg-elevated"
            }`}
          >
            <FileText className="w-4 h-4" aria-hidden="true" />
            Build Resume / Academic CV
          </button>
        </div>

        {statusMsg && (
          <div
            role="status"
            aria-live="polite"
            className="no-print p-3 rounded-lg bg-success-subtle text-success text-xs font-medium flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{statusMsg}</span>
          </div>
        )}

        {activeTab === "inspector" ? (
          <div className="no-print space-y-6 max-w-4xl">
            <div className="p-4 rounded-xl border border-border bg-elevated/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <strong>Data Minimisation & Local Storage:</strong> Profile{" "}
                  <code className="px-1 py-0.5 rounded bg-surface">{twin.profileId}</code>{" "}
                  (Schema v{twin.schemaVersion}) stays strictly inside this browser&apos;s IndexedDB with automatic corruption recovery.
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab("resume")}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cta text-cta-foreground font-semibold shrink-0"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" /> Build Resume →
              </button>
            </div>

            {/* Core Editable Fields */}
            <div className="p-6 rounded-xl border border-border bg-surface space-y-4">
              <h2 className="text-sm font-bold">Core Profile Context</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-semibold mb-1" htmlFor="prof-name">
                    Display Alias
                  </label>
                  <input
                    id="prof-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1" htmlFor="prof-stage">
                    Educational Stage
                  </label>
                  <select
                    id="prof-stage"
                    value={stage}
                    onChange={(e) => setStage(e.target.value as EducationStage)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                  >
                    {Object.entries(STAGE_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1" htmlFor="prof-hours">
                    Weekly Study Hours ({weeklyHours}h/wk — 0 = Pause)
                  </label>
                  <input
                    id="prof-hours"
                    type="number"
                    min={0}
                    max={60}
                    value={weeklyHours}
                    onChange={(e) => setWeeklyHours(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1" htmlFor="prof-loc">
                    Location
                  </label>
                  <input
                    id="prof-loc"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-semibold mb-1" htmlFor="prof-goals">
                    Current Goal / Open Question
                  </label>
                  <textarea
                    id="prof-goals"
                    rows={2}
                    value={goals}
                    onChange={(e) => setGoals(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleSaveProfileEdits}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-cta text-cta-foreground text-xs font-semibold"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" /> Save Corrections
                </button>
              </div>
            </div>

            {/* Demonstrated Competencies vs. Self-Reported Skills */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <section className="p-5 rounded-xl border border-border bg-surface space-y-3">
                <h2 className="text-sm font-bold flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-success" aria-hidden="true" />
                  Demonstrated Competencies ({twin.demonstratedCompetencies.length})
                </h2>
                <p className="text-xs text-muted">
                  Earned automatically by completing all tasks inside roadmap milestones.
                </p>
                {twin.demonstratedCompetencies.length === 0 ? (
                  <div className="p-4 rounded-lg bg-elevated/60 text-xs text-muted">
                    No milestone-verified competencies yet. Complete Milestone 1 in your Roadmap to earn verified evidence.
                  </div>
                ) : (
                  <ul className="space-y-2 text-xs">
                    {twin.demonstratedCompetencies.map((comp) => (
                      <li
                        key={`${comp.milestoneId}-${comp.skill}`}
                        className="p-2.5 rounded-lg bg-success-subtle/40 border border-success/30 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-semibold text-foreground">{comp.skill}</div>
                          <div className="text-[11px] text-muted">
                            Via: {comp.milestoneTitle}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-success-subtle text-success text-[10px] font-semibold">
                          Verified
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="p-5 rounded-xl border border-border bg-surface space-y-3">
                <h2 className="text-sm font-bold">
                  Self-Reported Skills ({twin.assessment.existingSkills.length})
                </h2>
                <p className="text-xs text-muted">
                  Skills and hobbies you reported during onboarding or profile edits.
                </p>
                <div className="flex flex-wrap gap-2">
                  {twin.assessment.existingSkills.map((sk) => (
                    <span
                      key={sk.name}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-elevated text-xs"
                    >
                      <span className="font-medium">{sk.name}</span>
                      <span className="text-muted">({sk.confidence})</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(sk.name)}
                        aria-label={`Remove ${sk.name}`}
                        className="text-muted hover:text-danger"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap sm:flex-nowrap gap-2 pt-2">
                  <input
                    type="text"
                    aria-label="Add self-reported skill"
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    placeholder="Add skill..."
                    className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-xs"
                  />
                  <select
                    value={newSkillConf}
                    onChange={(e) => setNewSkillConf(e.target.value as SkillConfidence)}
                    aria-label="Self-reported confidence"
                    className="px-2.5 py-2 rounded-lg border border-border bg-background text-xs"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleAddSkill}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-elevated hover:bg-border text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add
                  </button>
                </div>
              </section>
            </div>

            {/* Chronological Decision History */}
            <div className="p-6 rounded-xl border border-border bg-surface space-y-3">
              <h2 className="text-sm font-bold">
                Decision & Progress Audit Log ({twin.progressEvents.length})
              </h2>
              <ul className="divide-y divide-border text-xs max-h-72 overflow-y-auto">
                {twin.progressEvents.map((evt) => (
                  <li key={evt.id} className="py-2.5 flex items-start justify-between gap-4">
                    <span>{evt.summary}</span>
                    <span className="text-muted shrink-0 font-mono text-[11px]">
                      {new Date(evt.timestamp).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          /* ================= RESUME & ACADEMIC CV STUDIO ================= */
          <div className="space-y-6">
            {/* Top Studio Action Bar */}
            <div className="no-print p-4 rounded-xl border border-border bg-surface flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
                <div>
                  <label
                    htmlFor="res-template-mode"
                    className="block text-[11px] font-semibold text-muted mb-1"
                  >
                    Document Format
                  </label>
                  <select
                    id="res-template-mode"
                    value={resumeDraft.templateMode}
                    onChange={(e) =>
                      setResumeDraft({
                        ...resumeDraft,
                        templateMode: e.target.value as ResumeTemplateMode
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs font-medium"
                  >
                    {Object.entries(RESUME_TEMPLATE_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="res-target-opp"
                    className="block text-[11px] font-semibold text-muted mb-1"
                  >
                    Target Alignment Check (ATS / Scholarship Keywords)
                  </label>
                  <select
                    id="res-target-opp"
                    value={resumeDraft.targetOpportunityId ?? ""}
                    onChange={(e) =>
                      setResumeDraft({
                        ...resumeDraft,
                        targetOpportunityId: e.target.value || null
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-border bg-background text-xs font-medium"
                  >
                    <option value="">Active Career Pathway (Default)</option>
                    {CURATED_OPPORTUNITIES.map((opp) => (
                      <option key={opp.id} value={opp.id}>
                        {opp.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleSyncMilestones}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-elevated hover:bg-border text-xs font-semibold text-accent"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  Sync Roadmap Milestones
                </button>

                <button
                  type="button"
                  onClick={() =>
                    persistResumeToTwin(
                      resumeDraft,
                      `Saved ${RESUME_TEMPLATE_LABELS[resumeDraft.templateMode]} draft to Digital Twin.`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-semibold"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  Save to Twin
                </button>

                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cta text-cta-foreground text-xs font-semibold shadow-sm"
                >
                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  Print / Save PDF
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadResumeFile("md")}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" /> .md
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadResumeFile("txt")}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" /> ATS .txt
                </button>

                <button
                  type="button"
                  onClick={handleCopyPlainText}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-semibold"
                >
                  <ClipboardCopy className="w-3.5 h-3.5" aria-hidden="true" /> Copy
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Column: Editor & Readiness Score (Hidden in Print) */}
              <div className="no-print lg:col-span-5 space-y-5">
                {/* Deterministic ATS & Target Readiness Card */}
                <section className="p-5 rounded-xl border border-border bg-surface space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-secondary" aria-hidden="true" />
                      Readiness & Keyword Alignment
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-elevated text-accent font-mono text-xs font-bold">
                      {readiness.completenessScorePercent}%
                    </span>
                  </div>
                  <p className="text-[11px] text-muted">{readiness.targetLabel}</p>

                  <div className="w-full h-2 rounded-full bg-elevated overflow-hidden">
                    <div
                      className="h-full bg-accent transition-all"
                      style={{ width: `${readiness.completenessScorePercent}%` }}
                    />
                  </div>

                  {readiness.matchedKeywords.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-success">
                        Matched Target Skills ({readiness.matchedKeywords.length}):
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {readiness.matchedKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="px-2 py-0.5 rounded bg-success-subtle text-success text-[11px] font-medium"
                          >
                            ✓ {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {readiness.missingKeywords.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-[11px] font-semibold text-cta-text">
                        Missing / Next to Build in Roadmap ({readiness.missingKeywords.length}):
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {readiness.missingKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="px-2 py-0.5 rounded bg-cta-subtle text-cta-text text-[11px] font-medium"
                          >
                            + {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <ul className="space-y-1.5 pt-2 border-t border-border text-[11px]">
                    {readiness.completenessChecks.map((chk) => (
                      <li key={chk.id} className="flex items-start gap-2">
                        <span
                          className={
                            chk.passed ? "text-success font-bold" : "text-muted font-bold"
                          }
                        >
                          {chk.passed ? "✓" : "○"}
                        </span>
                        <span className={chk.passed ? "text-foreground" : "text-muted"}>
                          {chk.label}
                          {!chk.passed && (
                            <span className="block text-[10px] text-muted">{chk.tip}</span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>

                {/* Identity & Contact Section */}
                <section className="p-5 rounded-xl border border-border bg-surface space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold">1. Identity, Links & Summary</h2>
                    <button
                      type="button"
                      onClick={handleResetResumeFromTwin}
                      className="text-[11px] font-semibold text-accent hover:underline"
                    >
                      Reset from Twin
                    </button>
                  </div>

                  <div>
                    <label htmlFor="res-fullname" className="block font-semibold mb-1">
                      Full Name / Display Name
                    </label>
                    <input
                      id="res-fullname"
                      type="text"
                      value={resumeDraft.fullName}
                      onChange={(e) =>
                        setResumeDraft({ ...resumeDraft, fullName: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                    />
                  </div>

                  <div>
                    <label htmlFor="res-headline" className="block font-semibold mb-1">
                      Target Headline
                    </label>
                    <input
                      id="res-headline"
                      type="text"
                      value={resumeDraft.headline}
                      onChange={(e) =>
                        setResumeDraft({ ...resumeDraft, headline: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="res-email" className="block font-semibold mb-1">
                        Email (Optional)
                      </label>
                      <input
                        id="res-email"
                        type="email"
                        placeholder="student@example.edu"
                        value={resumeDraft.email}
                        onChange={(e) =>
                          setResumeDraft({ ...resumeDraft, email: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                      />
                    </div>
                    <div>
                      <label htmlFor="res-loc" className="block font-semibold mb-1">
                        City / Location
                      </label>
                      <input
                        id="res-loc"
                        type="text"
                        value={resumeDraft.location}
                        onChange={(e) =>
                          setResumeDraft({ ...resumeDraft, location: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="res-github" className="block font-semibold mb-1">
                        GitHub / Portfolio HTTPS URL
                      </label>
                      <input
                        id="res-github"
                        type="url"
                        placeholder="https://github.com/..."
                        value={resumeDraft.portfolioOrGithubUrl}
                        onChange={(e) =>
                          setResumeDraft({
                            ...resumeDraft,
                            portfolioOrGithubUrl: e.target.value
                          })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                      />
                    </div>
                    <div>
                      <label htmlFor="res-linkedin" className="block font-semibold mb-1">
                        LinkedIn HTTPS URL
                      </label>
                      <input
                        id="res-linkedin"
                        type="url"
                        placeholder="https://linkedin.com/in/..."
                        value={resumeDraft.linkedinUrl}
                        onChange={(e) =>
                          setResumeDraft({ ...resumeDraft, linkedinUrl: e.target.value })
                        }
                        className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="res-summary" className="block font-semibold mb-1">
                      Summary Statement
                    </label>
                    <textarea
                      id="res-summary"
                      rows={3}
                      value={resumeDraft.summary}
                      onChange={(e) =>
                        setResumeDraft({ ...resumeDraft, summary: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                    />
                  </div>

                  <label className="flex items-center gap-2 pt-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={resumeDraft.includeInProgressRoadmap}
                      onChange={(e) =>
                        setResumeDraft({
                          ...resumeDraft,
                          includeInProgressRoadmap: e.target.checked
                        })
                      }
                      className="accent-[#2B4C7E]"
                    />
                    <span className="text-[11px] text-muted">
                      Include unlocked Roadmap coursework under &ldquo;Active Coursework in Progress&rdquo;
                    </span>
                  </label>
                </section>

                {/* Education Editor */}
                <section className="p-5 rounded-xl border border-border bg-surface space-y-3 text-xs">
                  <h2 className="text-sm font-bold">2. Education ({resumeDraft.educationEntries.length})</h2>
                  <ul className="space-y-2">
                    {resumeDraft.educationEntries.map((edu) => (
                      <li
                        key={edu.id}
                        className="p-2.5 rounded-lg border border-border bg-background flex items-start justify-between gap-2"
                      >
                        <div>
                          <div className="font-semibold">{edu.institution}</div>
                          <div className="text-[11px] text-muted">
                            {edu.credential} · {edu.year}
                            {edu.scoreNote ? ` · ${edu.scoreNote}` : ""}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setResumeDraft({
                              ...resumeDraft,
                              educationEntries: resumeDraft.educationEntries.filter(
                                (x) => x.id !== edu.id
                              )
                            })
                          }
                          aria-label={`Remove ${edu.institution}`}
                          className="text-muted hover:text-danger"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>

                  <div className="space-y-2 pt-2 border-t border-border">
                    <input
                      type="text"
                      aria-label="School or University Name"
                      placeholder="School / College / University name"
                      value={newEduInst}
                      onChange={(e) => setNewEduInst(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                    />
                    <input
                      type="text"
                      aria-label="Degree, Stream, or Board"
                      placeholder="Board / Stream / Degree (e.g., CBSE Class 10 or B.Tech CSE)"
                      value={newEduCred}
                      onChange={(e) => setNewEduCred(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        aria-label="Graduation or Study Year"
                        placeholder="Year (e.g., 2026)"
                        value={newEduYear}
                        onChange={(e) => setNewEduYear(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-border bg-background"
                      />
                      <input
                        type="text"
                        aria-label="CGPA or Percentage (Optional)"
                        placeholder="Score / CGPA (Optional)"
                        value={newEduScore}
                        onChange={(e) => setNewEduScore(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-border bg-background"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleAddEducation}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-elevated hover:bg-border font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add Education
                    </button>
                  </div>
                </section>

                {/* Projects & Verified Proof Editor */}
                <section className="p-5 rounded-xl border border-border bg-surface space-y-3 text-xs">
                  <h2 className="text-sm font-bold">
                    3. Projects & Proof-of-Work ({resumeDraft.projectsAndProof.length})
                  </h2>
                  <ul className="space-y-2">
                    {resumeDraft.projectsAndProof.map((proj) => (
                      <li
                        key={proj.id}
                        className="p-2.5 rounded-lg border border-border bg-background space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-semibold">{proj.title}</span>
                            {proj.isVerifiedFromTwin && (
                              <span className="ml-2 px-1.5 py-0.5 rounded bg-success-subtle text-success text-[10px] font-semibold">
                                Twin Verified
                              </span>
                            )}
                            <div className="text-[11px] text-muted">
                              {proj.subtitle} {proj.period ? `· ${proj.period}` : ""}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setResumeDraft({
                                ...resumeDraft,
                                projectsAndProof: resumeDraft.projectsAndProof.filter(
                                  (p) => p.id !== proj.id
                                )
                              })
                            }
                            aria-label={`Remove project ${proj.title}`}
                            className="text-muted hover:text-danger shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="space-y-2 pt-2 border-t border-border">
                    <input
                      type="text"
                      aria-label="New project or exhibition title"
                      placeholder="Project / Science Exhibition / Case Study Title"
                      value={newProjTitle}
                      onChange={(e) => setNewProjTitle(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        aria-label="Project role or context"
                        placeholder="Role / Context (e.g., Hackathon)"
                        value={newProjSub}
                        onChange={(e) => setNewProjSub(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-border bg-background"
                      />
                      <input
                        type="text"
                        aria-label="Project year or duration"
                        placeholder="Year (e.g., 2026)"
                        value={newProjPeriod}
                        onChange={(e) => setNewProjPeriod(e.target.value)}
                        className="px-3 py-2 rounded-lg border border-border bg-background"
                      />
                    </div>
                    <input
                      type="url"
                      aria-label="Project HTTPS link (Optional)"
                      placeholder="https://github.com/... (Optional)"
                      value={newProjLink}
                      onChange={(e) => setNewProjLink(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                    />
                    <textarea
                      rows={3}
                      aria-label="Project impact bullet points (one per line)"
                      placeholder="Enter 1–4 concrete bullet points (one per line)..."
                      value={newProjBulletsText}
                      onChange={(e) => setNewProjBulletsText(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg border border-border bg-background"
                    />
                    <button
                      type="button"
                      onClick={handleAddProject}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-elevated hover:bg-border font-semibold"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add Project / Proof
                    </button>
                  </div>
                </section>

                {/* Achievements Editor */}
                <section className="p-5 rounded-xl border border-border bg-surface space-y-3 text-xs">
                  <h2 className="text-sm font-bold">
                    4. Highlights, Awards & Leadership ({resumeDraft.achievements.length})
                  </h2>
                  <ul className="space-y-1.5">
                    {resumeDraft.achievements.map((ach, idx) => (
                      <li
                        key={`${idx}-${ach.slice(0, 20)}`}
                        className="p-2 rounded-lg border border-border bg-background flex items-start justify-between gap-2"
                      >
                        <span>{ach}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setResumeDraft({
                              ...resumeDraft,
                              achievements: resumeDraft.achievements.filter(
                                (_, i) => i !== idx
                              )
                            })
                          }
                          aria-label="Remove highlight"
                          className="text-muted hover:text-danger shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      aria-label="Add achievement, award, or extracurricular"
                      placeholder="Add award, scholarship, club role, or Olympiad..."
                      value={newAchievement}
                      onChange={(e) => setNewAchievement(e.target.value)}
                      className="flex-1 px-3 py-2 rounded-lg border border-border bg-background"
                    />
                    <button
                      type="button"
                      onClick={handleAddAchievement}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-elevated hover:bg-border font-semibold shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Add
                    </button>
                  </div>
                </section>
              </div>

              {/* Right Column: Live Print-Ready Resume Sheet (#forge-resume-sheet) */}
              <div className="lg:col-span-7">
                <article
                  id="forge-resume-sheet"
                  aria-label="Live Resume Preview"
                  className="p-6 sm:p-10 rounded-xl border border-[#D5E2E6] bg-white text-[#14213D] shadow-sm space-y-5 leading-relaxed"
                >
                  {/* Header */}
                  <div className="border-b-2 border-[#2B4C7E] pb-4">
                    <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#14213D]">
                      {resumeDraft.fullName}
                    </h2>
                    <div className="text-sm font-semibold text-[#2B4C7E] mt-1">
                      {resumeDraft.headline}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#475569] mt-2">
                      {resumeDraft.location && <span>{resumeDraft.location}</span>}
                      {resumeDraft.email && <span>· {resumeDraft.email}</span>}
                      {resumeDraft.portfolioOrGithubUrl &&
                        isSafeExternalUrl(resumeDraft.portfolioOrGithubUrl) && (
                          <span>· {resumeDraft.portfolioOrGithubUrl}</span>
                        )}
                      {resumeDraft.linkedinUrl &&
                        isSafeExternalUrl(resumeDraft.linkedinUrl) && (
                          <span>· {resumeDraft.linkedinUrl}</span>
                        )}
                    </div>
                  </div>

                  {/* Summary */}
                  <section className="space-y-1.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B4C7E]">
                      {resumeDraft.templateMode === "academic_scholarship_cv"
                        ? "Academic & Exploration Summary"
                        : "Profile Summary"}
                    </h3>
                    <p className="text-xs text-[#1E293B] leading-relaxed">
                      {resumeDraft.summary}
                    </p>
                  </section>

                  {/* Skills & Demonstrated Competencies */}
                  <section className="space-y-1.5">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B4C7E]">
                      Skills & Competencies
                    </h3>
                    <div className="text-xs text-[#1E293B] space-y-1">
                      {twin.demonstratedCompetencies.length > 0 && (
                        <div>
                          <strong className="text-[#14213D]">
                            Milestone-Demonstrated (Forge Verified):
                          </strong>{" "}
                          {twin.demonstratedCompetencies.map((c) => c.skill).join(", ")}
                        </div>
                      )}
                      {twin.assessment.existingSkills.length > 0 && (
                        <div>
                          <strong className="text-[#14213D]">
                            Foundational & Self-Reported:
                          </strong>{" "}
                          {twin.assessment.existingSkills
                            .map((s) => `${s.name} (${s.confidence})`)
                            .join(", ")}
                        </div>
                      )}
                      {twin.assessment.subjectsStudied.length > 0 && (
                        <div>
                          <strong className="text-[#14213D]">Core Coursework:</strong>{" "}
                          {twin.assessment.subjectsStudied.join(", ")}
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Education */}
                  {resumeDraft.educationEntries.length > 0 && (
                    <section className="space-y-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B4C7E]">
                        Education
                      </h3>
                      <div className="space-y-2.5">
                        {resumeDraft.educationEntries.map((edu) => (
                          <div key={edu.id} className="text-xs">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <strong className="text-[#14213D] font-bold">
                                {edu.institution}
                              </strong>
                              <span className="text-[#475569] font-medium">{edu.year}</span>
                            </div>
                            <div className="text-[#334155]">
                              {edu.credential}
                              {edu.scoreNote ? ` · ${edu.scoreNote}` : ""}
                            </div>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Projects & Proof of Work */}
                  {resumeDraft.projectsAndProof.length > 0 && (
                    <section className="space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B4C7E]">
                        {resumeDraft.templateMode === "academic_scholarship_cv"
                          ? "Academic Projects & Exploration Proof-of-Work"
                          : "Projects & Verified Proof-of-Work"}
                      </h3>
                      <div className="space-y-3">
                        {resumeDraft.projectsAndProof.map((proj) => (
                          <div key={proj.id} className="text-xs space-y-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <div>
                                <strong className="text-[#14213D] font-bold">
                                  {proj.title}
                                </strong>
                                {proj.subtitle && (
                                  <span className="text-[#475569]"> · {proj.subtitle}</span>
                                )}
                              </div>
                              {proj.period && (
                                <span className="text-[#475569] font-medium">
                                  {proj.period}
                                </span>
                              )}
                            </div>
                            {proj.linkUrl && isSafeExternalUrl(proj.linkUrl) && (
                              <div className="text-[11px] text-[#2B4C7E] font-mono">
                                {proj.linkUrl}
                              </div>
                            )}
                            <ul className="list-disc pl-4 space-y-0.5 text-[#1E293B]">
                              {proj.bullets.map((b, bIdx) => (
                                <li key={`${proj.id}-b-${bIdx}`}>{b}</li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Active Coursework in Progress */}
                  {activeCoursework.length > 0 && (
                    <section className="space-y-1.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B4C7E]">
                        Active Roadmap Coursework in Progress
                      </h3>
                      <ul className="list-disc pl-4 text-xs text-[#334155] space-y-0.5">
                        {activeCoursework.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {/* Highlights & Achievements */}
                  {resumeDraft.achievements.length > 0 && (
                    <section className="space-y-1.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#2B4C7E]">
                        Highlights & Working Strengths
                      </h3>
                      <ul className="list-disc pl-4 text-xs text-[#1E293B] space-y-0.5">
                        {resumeDraft.achievements.map((ach, idx) => (
                          <li key={`${idx}-${ach.slice(0, 15)}`}>{ach}</li>
                        ))}
                      </ul>
                    </section>
                  )}
                </article>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
