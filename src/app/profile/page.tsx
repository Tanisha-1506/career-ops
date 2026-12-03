"use client";

import React, { useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  Download,
  Loader2,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Upload
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useCareerOps } from "@/components/providers/career-ops-provider";
import { migrateAndRecoverTwin } from "@/lib/db/twin-store";
import { STAGE_LABELS } from "@/lib/domain/career-engine";
import { EducationStage, SkillConfidence } from "@/types/career-ops";

export default function ProfilePage() {
  const { twin, isHydrating, updateTwin, replaceTwin } = useCareerOps();

  const [displayName, setDisplayName] = useState("");
  const [stage, setStage] = useState<EducationStage>("class_10");
  const [weeklyHours, setWeeklyHours] = useState(6);
  const [location, setLocation] = useState("");
  const [goals, setGoals] = useState("");
  const [newSkill, setNewSkill] = useState("");
  const [newSkillConf, setNewSkillConf] = useState<SkillConfidence>("beginner");
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!twin) return;
    setDisplayName(twin.displayName);
    setStage(twin.assessment.educationStage);
    setWeeklyHours(twin.assessment.weeklyHoursAvailable);
    setLocation(twin.assessment.location);
    setGoals(twin.assessment.longTermGoals);
  }, [twin]);

  if (isHydrating || !twin) {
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
    a.download = `career-ops-twin-${twin.profileId}.json`;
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

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              Career Digital Twin 2.0 Inspector
            </h1>
            <p className="text-sm text-muted mt-1">
              Inspect, edit, export, or verify every record personalising your Career Ops decisions.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" /> Export JSON
            </button>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" /> Import JSON
              <input
                type="file"
                accept="application/json"
                onChange={handleImportJson}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-border bg-elevated/70 flex items-start gap-2.5 text-xs">
          <ShieldCheck className="w-4 h-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>Data Minimisation & Local Storage:</strong> Profile{" "}
            <code className="px-1 py-0.5 rounded bg-surface">{twin.profileId}</code>{" "}
            (Schema v{twin.schemaVersion}) stays strictly inside this browser&apos;s IndexedDB with automatic corruption recovery.
          </div>
        </div>

        {statusMsg && (
          <div
            role="status"
            aria-live="polite"
            className="p-3 rounded-lg bg-success-subtle text-success text-xs font-medium flex items-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            {statusMsg}
          </div>
        )}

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
    </AppShell>
  );
}
