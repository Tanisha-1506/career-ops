"use client";

import React, { useEffect, useState } from "react";
import {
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
import { CareerDigitalTwinSchema } from "@/lib/validation/schemas";
import { STAGE_LABELS } from "@/lib/domain/career-engine";
import { EducationStage, SkillConfidence } from "@/types/career-ops";

export default function ProfilePage() {
  const { twin, isHydrating, updateTwin, replaceTwin } = useCareerOps();

  const [displayName, setDisplayName] = useState("");
  const [stage, setStage] = useState<EducationStage>("undergraduate");
  const [weeklyHours, setWeeklyHours] = useState(10);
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
        weeklyHoursAvailable: Math.min(60, Math.max(1, Number(weeklyHours) || 10)),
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
    setStatusMsg(`Added skill "${clean}".`);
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
      const validated = CareerDigitalTwinSchema.safeParse(raw);
      if (!validated.success) {
        setStatusMsg("Import rejected: File failed CareerDigitalTwin schema validation.");
        return;
      }
      await replaceTwin(validated.data);
      setStatusMsg("Successfully imported and validated Career Digital Twin snapshot.");
    } catch {
      setStatusMsg("Import failed: Invalid JSON file.");
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-4xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              My Profile · Career Digital Twin
            </h1>
            <p className="text-sm text-muted mt-1">
              Inspect, correct, or export every piece of structured context Career Ops maintains about you.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-medium"
            >
              <Download className="w-3.5 h-3.5" /> Export JSON
            </button>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-border bg-surface hover:bg-elevated text-xs font-medium cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Import JSON
              <input
                type="file"
                accept="application/json"
                onChange={handleImportJson}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Local Persistence Disclosure */}
        <div className="p-4 rounded-xl border border-border bg-surface flex items-start gap-2.5 text-xs">
          <ShieldCheck className="w-4 h-4 text-success shrink-0 mt-0.5" />
          <div>
            <strong>Local Browser Persistence Disclosure:</strong> Your Career Digital Twin (<code>{twin.profileId}</code>) is stored locally in this browser via IndexedDB. It persists across reloads and navigation without sending private profile state to third-party databases, and is not automatically synced across separate devices unless you export/import JSON.
          </div>
        </div>

        {statusMsg && (
          <div className="p-3 rounded-lg bg-elevated text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-success" />
            {statusMsg}
          </div>
        )}

        {/* Editable Core Fields */}
        <div className="p-6 rounded-xl border border-border bg-surface space-y-4">
          <h2 className="text-sm font-semibold">Inspect & Correct Profile Context</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-medium mb-1" htmlFor="prof-name">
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
              <label className="block font-medium mb-1" htmlFor="prof-stage">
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
              <label className="block font-medium mb-1" htmlFor="prof-hours">
                Weekly Study Hours ({weeklyHours}h/wk)
              </label>
              <input
                id="prof-hours"
                type="number"
                min={1}
                max={60}
                value={weeklyHours}
                onChange={(e) => setWeeklyHours(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background"
              />
            </div>

            <div>
              <label className="block font-medium mb-1" htmlFor="prof-loc">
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
              <label className="block font-medium mb-1" htmlFor="prof-goals">
                Long-Term Goals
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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-medium"
            >
              <Save className="w-3.5 h-3.5" /> Save Profile Corrections
            </button>
          </div>
        </div>

        {/* Skills & Confidence Inventory */}
        <div className="p-6 rounded-xl border border-border bg-surface space-y-4">
          <h2 className="text-sm font-semibold">
            Skills & Confidence Matrix ({twin.assessment.existingSkills.length})
          </h2>
          <div className="flex flex-wrap gap-2">
            {twin.assessment.existingSkills.map((sk) => (
              <span
                key={sk.name}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-background border border-border text-xs"
              >
                <span className="font-medium">{sk.name}</span>
                <span className="text-muted">({sk.confidence})</span>
                {sk.verifiedByMilestone && (
                  <span className="px-1.5 py-0.5 rounded bg-success-subtle text-success text-[10px]">
                    Milestone Verified
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(sk.name)}
                  aria-label={`Remove ${sk.name}`}
                  className="text-muted hover:text-danger"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
          </div>

          <div className="flex flex-wrap sm:flex-nowrap gap-2 pt-2">
            <input
              type="text"
              value={newSkill}
              onChange={(e) => setNewSkill(e.target.value)}
              placeholder="Add skill..."
              className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-xs"
            />
            <select
              value={newSkillConf}
              onChange={(e) => setNewSkillConf(e.target.value as SkillConfidence)}
              aria-label="New skill confidence"
              className="px-3 py-2 rounded-lg border border-border bg-background text-xs"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            <button
              type="button"
              onClick={handleAddSkill}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-elevated hover:bg-border text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </div>

        {/* Full Chronological Progress History */}
        <div className="p-6 rounded-xl border border-border bg-surface space-y-3">
          <h2 className="text-sm font-semibold">
            Progress & Decision History ({twin.progressEvents.length})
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
