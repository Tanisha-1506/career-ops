"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Moon,
  Plus,
  RefreshCw,
  Server,
  Sun,
  Trash2,
  Users
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useCareerOps } from "@/components/providers/career-ops-provider";

export default function SettingsPage() {
  const {
    twin,
    theme,
    setThemeExplicit,
    aiStatus,
    refreshAIStatus,
    profiles,
    loadDemoProfile,
    switchProfile,
    createNewGuestProfile,
    deleteCurrentProfile,
    wipeAllProfiles
  } = useCareerOps();

  const [guestName, setGuestName] = useState("");
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [checkingAI, setCheckingAI] = useState(false);

  const handleRecheckAI = async () => {
    setCheckingAI(true);
    try {
      await refreshAIStatus();
    } finally {
      setCheckingAI(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6 max-w-3xl">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Settings, Accessibility & Privacy
          </h1>
          <p className="text-sm text-muted mt-1">
            60-30-10 calm daylight & dark themes, server AI diagnostics, isolated persona switching, and local data deletion.
          </p>
        </div>

        {/* Theme Preferences */}
        <section className="p-6 rounded-xl border border-border bg-surface space-y-4">
          <h2 className="text-sm font-bold">Colour Palette & Visual Comfort</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <button
              type="button"
              aria-pressed={theme === "light"}
              onClick={() => setThemeExplicit("light")}
              className={`p-4 rounded-xl border flex items-center justify-between text-left ${
                theme === "light"
                  ? "border-accent bg-elevated"
                  : "border-border bg-background"
              }`}
            >
              <span className="flex items-center gap-2.5 font-semibold">
                <Sun className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                <span>
                  Warm Off-White & Slate (#F8F9FA)
                  <span className="block text-[11px] font-normal text-muted">
                    Low eye-strain default · Sage & Warm Amber
                  </span>
                </span>
              </span>
              {theme === "light" && (
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              aria-pressed={theme === "dark"}
              onClick={() => setThemeExplicit("dark")}
              className={`p-4 rounded-xl border flex items-center justify-between text-left ${
                theme === "dark"
                  ? "border-accent bg-elevated"
                  : "border-border bg-background"
              }`}
            >
              <span className="flex items-center gap-2.5 font-semibold">
                <Moon className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
                <span>
                  Deep Slate Dark (#0F172A)
                  <span className="block text-[11px] font-normal text-muted">
                    High-contrast evening focus
                  </span>
                </span>
              </span>
              {theme === "dark" && (
                <CheckCircle2 className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
              )}
            </button>
          </div>
        </section>

        {/* Server-Side Gemini Diagnostics */}
        <section className="p-6 rounded-xl border border-border bg-surface space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold flex items-center gap-2">
              <Server className="w-4 h-4 text-accent" aria-hidden="true" />
              AI Service & Offline Resilience Status
            </h2>
            <button
              type="button"
              onClick={handleRecheckAI}
              disabled={checkingAI}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-elevated hover:bg-border text-xs font-semibold"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${checkingAI ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Re-check
            </button>
          </div>

          <div className="p-4 rounded-lg bg-background border border-border text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-muted">Server Key Configured:</span>
              <span className="font-mono font-semibold">
                {aiStatus.configured ? "Yes (Server-Only)" : "No"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Active Intelligence Mode:</span>
              <span
                className={`font-semibold ${
                  aiStatus.verifiedLive ? "text-success" : "text-accent"
                }`}
              >
                {aiStatus.verifiedLive
                  ? `Verified Live Gemini (${aiStatus.selectedModel})`
                  : "Deterministic Offline Knowledge Engine"}
              </span>
            </div>
            {aiStatus.availableModels.length > 0 && (
              <div>
                <span className="text-muted">Verified Accessible Models: </span>
                <span className="font-mono text-[11px]">
                  {aiStatus.availableModels.slice(0, 6).join(", ")}
                </span>
              </div>
            )}
            <p className="text-muted pt-1 border-t border-border">{aiStatus.message}</p>
          </div>
        </section>

        {/* Multi-Persona & Guest Session Isolation */}
        <section className="p-6 rounded-xl border border-border bg-surface space-y-4">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Users className="w-4 h-4 text-accent" aria-hidden="true" />
            Isolated Profiles & Showcase Personas
          </h2>
          <p className="text-xs text-muted">
            Switch between isolated student sessions or load any stage persona without mixing Digital Twin data.
          </p>

          <div className="flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              onClick={() => loadDemoProfile("class10")}
              className="px-3.5 py-2 rounded-lg bg-cta text-cta-foreground font-semibold"
            >
              Load Class 10 Explorer (Primary)
            </button>
            <button
              type="button"
              onClick={() => loadDemoProfile("engineering")}
              className="px-3.5 py-2 rounded-lg border border-border bg-elevated hover:bg-border font-semibold"
            >
              Load 2nd-Yr Engineering Demo
            </button>
            <button
              type="button"
              onClick={() => loadDemoProfile("commerce")}
              className="px-3.5 py-2 rounded-lg border border-border bg-elevated hover:bg-border font-semibold"
            >
              Load Commerce & Policy Demo
            </button>
          </div>

          <div className="space-y-2 text-xs pt-2">
            {profiles.map((p) => {
              const active = twin?.profileId === p.profileId;
              return (
                <div
                  key={p.profileId}
                  className={`p-3 rounded-lg border flex items-center justify-between gap-2 ${
                    active
                      ? "border-accent bg-elevated"
                      : "border-border bg-background"
                  }`}
                >
                  <div className="truncate">
                    <span className="font-semibold">{p.displayName}</span>
                    <span className="text-muted ml-2 font-mono text-[11px]">
                      ({p.profileId})
                    </span>
                  </div>
                  {active ? (
                    <span className="text-accent font-bold shrink-0">Active</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => switchProfile(p.profileId)}
                      className="px-3 py-1 rounded bg-surface border border-border hover:bg-elevated font-semibold shrink-0"
                    >
                      Switch
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <input
              type="text"
              aria-label="New isolated guest alias"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="New isolated guest alias..."
              className="flex-1 px-3 py-2 rounded-lg border border-border bg-background text-xs"
            />
            <button
              type="button"
              onClick={async () => {
                await createNewGuestProfile(guestName || "Guest Explorer");
                setGuestName("");
              }}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" /> Create Guest Session
            </button>
          </div>
        </section>

        {/* Data Deletion */}
        <section className="p-6 rounded-xl border border-danger/40 bg-surface space-y-4">
          <h2 className="text-sm font-bold text-danger flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
            User-Controlled Data Deletion
          </h2>
          <p className="text-xs text-muted">
            Delete the active profile or wipe all local IndexedDB records (including any quarantined backups) from this browser.
          </p>

          <div className="flex flex-wrap gap-3 text-xs">
            <button
              type="button"
              onClick={() => deleteCurrentProfile()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border bg-background hover:bg-elevated font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5 text-danger" aria-hidden="true" />
              Delete Current Profile ({twin?.displayName})
            </button>

            {!confirmWipe ? (
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="px-4 py-2 rounded-lg bg-danger text-white font-semibold"
              >
                Wipe All Browser Data
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await wipeAllProfiles();
                    setConfirmWipe(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-danger text-white font-bold"
                >
                  Confirm Permanent Wipe
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWipe(false)}
                  className="px-3 py-2 rounded-lg border border-border bg-background font-medium"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
