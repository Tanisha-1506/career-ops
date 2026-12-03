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
          <h1 className="text-2xl font-bold tracking-tight">Settings & System Controls</h1>
          <p className="text-sm text-muted mt-1">
            Appearance, server-side Gemini API diagnostics, isolated profile switching, and data privacy controls.
          </p>
        </div>

        {/* Theme Preferences */}
        <section className="p-6 rounded-xl border border-border bg-surface space-y-4">
          <h2 className="text-sm font-semibold">Appearance & Theme</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <button
              type="button"
              onClick={() => setThemeExplicit("dark")}
              className={`p-4 rounded-xl border flex items-center justify-between ${
                theme === "dark"
                  ? "border-accent bg-accent-subtle"
                  : "border-border bg-background"
              }`}
            >
              <span className="flex items-center gap-2.5 font-medium">
                <Moon className="w-4 h-4 text-accent" />
                Obsidian Dark (#09090B)
              </span>
              {theme === "dark" && <CheckCircle2 className="w-4 h-4 text-accent" />}
            </button>

            <button
              type="button"
              onClick={() => setThemeExplicit("light")}
              className={`p-4 rounded-xl border flex items-center justify-between ${
                theme === "light"
                  ? "border-accent bg-accent-subtle"
                  : "border-border bg-background"
              }`}
            >
              <span className="flex items-center gap-2.5 font-medium">
                <Sun className="w-4 h-4 text-accent" />
                Accessible Daylight (#FAFAFA)
              </span>
              {theme === "light" && <CheckCircle2 className="w-4 h-4 text-accent" />}
            </button>
          </div>
        </section>

        {/* Server-Side Gemini Diagnostics */}
        <section className="p-6 rounded-xl border border-border bg-surface space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Server className="w-4 h-4 text-accent" />
              Server-Side Gemini API Diagnostics
            </h2>
            <button
              type="button"
              onClick={handleRecheckAI}
              disabled={checkingAI}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-elevated hover:bg-border text-xs font-medium"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingAI ? "animate-spin" : ""}`} />
              Re-verify
            </button>
          </div>

          <div className="p-4 rounded-lg bg-background border border-border text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-muted">Server Key Present (.env.local):</span>
              <span className="font-mono font-semibold">
                {aiStatus.configured ? "Yes (Server-Only)" : "No"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Live Model Verification:</span>
              <span
                className={`font-semibold ${
                  aiStatus.verifiedLive ? "text-success" : "text-warning"
                }`}
              >
                {aiStatus.verifiedLive
                  ? `Verified (${aiStatus.selectedModel})`
                  : "Offline Demo Fallback Active"}
              </span>
            </div>
            {aiStatus.availableModels.length > 0 && (
              <div>
                <span className="text-muted">Accessible Models: </span>
                <span className="font-mono text-[11px]">
                  {aiStatus.availableModels.slice(0, 6).join(", ")}
                </span>
              </div>
            )}
            <p className="text-muted pt-1 border-t border-border">{aiStatus.message}</p>
          </div>
        </section>

        {/* Isolated Session / Multi-Profile Switcher */}
        <section className="p-6 rounded-xl border border-border bg-surface space-y-4">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Users className="w-4 h-4 text-accent" />
            Isolated Local Profiles & Demo Mode
          </h2>
          <p className="text-xs text-muted">
            Switch between isolated guest sessions or reset the labelled Second-Year Engineering Demonstration Profile cleanly.
          </p>

          <div className="space-y-2 text-xs">
            {profiles.map((p) => {
              const active = twin?.profileId === p.profileId;
              return (
                <div
                  key={p.profileId}
                  className={`p-3 rounded-lg border flex items-center justify-between ${
                    active
                      ? "border-accent bg-accent-subtle/40"
                      : "border-border bg-background"
                  }`}
                >
                  <div>
                    <span className="font-semibold">{p.displayName}</span>
                    <span className="text-muted ml-2 font-mono text-[11px]">
                      ({p.profileId})
                    </span>
                  </div>
                  {active ? (
                    <span className="text-accent font-semibold">Active</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => switchProfile(p.profileId)}
                      className="px-3 py-1 rounded bg-elevated hover:bg-border font-medium"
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
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-elevated hover:bg-border text-xs font-medium"
            >
              <Plus className="w-3.5 h-3.5" /> Create Isolated Guest
            </button>
            <button
              type="button"
              onClick={() => loadDemoProfile()}
              className="px-3.5 py-2 rounded-lg bg-accent text-accent-foreground text-xs font-medium"
            >
              Reset & Load 2nd-Yr Eng Demo
            </button>
          </div>
        </section>

        {/* Privacy & Destructive Reset Controls */}
        <section className="p-6 rounded-xl border border-danger/40 bg-surface space-y-4">
          <h2 className="text-sm font-semibold text-danger flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            Data Deletion & Reset
          </h2>
          <p className="text-xs text-muted">
            Permanently delete the currently active profile or wipe all Career Ops IndexedDB records from this browser.
          </p>

          <div className="flex flex-wrap gap-3 text-xs">
            <button
              type="button"
              onClick={() => deleteCurrentProfile()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-border bg-background hover:bg-elevated font-medium"
            >
              <Trash2 className="w-3.5 h-3.5 text-danger" />
              Delete Current Profile ({twin?.displayName})
            </button>

            {!confirmWipe ? (
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="px-4 py-2 rounded-lg bg-danger text-white font-medium"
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
                  className="px-4 py-2 rounded-lg bg-danger text-white font-semibold"
                >
                  Confirm Permanent Wipe
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWipe(false)}
                  className="px-3 py-2 rounded-lg border border-border bg-background"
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
