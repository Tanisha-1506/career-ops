"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  FlaskConical,
  GitBranch,
  Moon,
  Play,
  Radar,
  ShieldAlert,
  Sparkles,
  Sun
} from "lucide-react";
import { useForge } from "@/components/providers/forge-provider";

export default function LandingPage() {
  const router = useRouter();
  const { twin, theme, toggleTheme, aiStatus, loadDemoProfile } = useForge();
  const [loadingPreset, setLoadingPreset] = useState<string | null>(null);

  const handleLoadDemo = async (preset: "class10" | "engineering") => {
    setLoadingPreset(preset);
    try {
      await loadDemoProfile(preset);
      router.push("/discover");
    } finally {
      setLoadingPreset(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <a
        href="#landing-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-accent focus:text-accent-foreground focus:font-semibold text-sm"
      >
        Skip to main content
      </a>

      {/* Wrap-safe responsive header (zero overflow at 320px) */}
      <header className="border-b border-border bg-surface/90 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-accent flex items-center justify-center text-accent-foreground shadow-sm">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-6 h-6 sm:w-7 sm:h-7"
                aria-hidden="true"
              >
                <path d="M4 10h12a4 4 0 0 0 4-4H7L4 10Z" />
                <path d="M9 10v5a2 2 0 0 1-2 2H5v3h14v-3h-2a2 2 0 0 1-2-2v-5" />
                <path d="m17 3 1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z" />
              </svg>
            </div>
            <div>
              <div className="font-extrabold tracking-tight text-xl sm:text-2xl leading-none text-foreground">
                Forge
              </div>
              <div className="text-[11px] sm:text-xs text-muted mt-1 font-medium">
                Personal AI Career Operating System
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                aiStatus.verifiedLive
                  ? "bg-success-subtle text-success"
                  : "bg-elevated text-foreground"
              }`}
            >
              {aiStatus.verifiedLive
                ? `Gemini Live (${aiStatus.selectedModel})`
                : "Deterministic Engine Ready"}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="p-2 rounded-lg border border-border bg-background hover:bg-elevated transition-colors min-w-[38px] min-h-[38px] flex items-center justify-center"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <Link
              href="/dashboard"
              className="px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-accent text-accent-foreground hover:opacity-95 transition-opacity"
            >
              Command Centre
            </Link>
          </div>
        </div>
      </header>

      <main id="landing-main" tabIndex={-1} className="flex-1 outline-none">
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-12 pb-12 sm:pt-16 sm:pb-16">
          {/* Fuller Hero Brand Lockup */}
          <div className="flex flex-wrap items-center gap-4 mb-6">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-accent flex items-center justify-center text-accent-foreground shadow-sm">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-8 h-8 sm:w-9 sm:h-9"
                aria-hidden="true"
              >
                <path d="M4 10h12a4 4 0 0 0 4-4H7L4 10Z" />
                <path d="M9 10v5a2 2 0 0 1-2 2H5v3h14v-3h-2a2 2 0 0 1-2-2v-5" />
                <path d="m17 3 1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z" />
              </svg>
            </div>
            <div>
              <div className="text-3xl sm:text-4xl font-extrabold tracking-tight text-accent leading-none">
                Forge
              </div>
              <div className="mt-2 inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-elevated text-xs font-medium text-foreground">
                <Sparkles className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                <span>Your future. One step ahead. · Class 10 to Early-Career</span>
              </div>
            </div>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight max-w-3xl text-foreground">
            Calm, evidence-backed clarity for every stream and career crossroads.
          </h1>

          <p className="mt-5 text-base sm:text-lg text-muted max-w-2xl leading-relaxed">
            Built first for <strong className="text-foreground">Class 10 students</strong> navigating MPC, BiPC, Commerce, Design, and Vocational streams—and adaptable through college—Forge pairs a private <strong className="text-foreground">Career Digital Twin</strong> with deterministic dependency checks, What-If Scenario simulation, and grounded Gemini coaching.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-cta text-cta-foreground font-semibold text-sm hover:opacity-95 transition-opacity shadow-sm"
            >
              Start Assessment
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <button
              type="button"
              onClick={() => handleLoadDemo("class10")}
              disabled={loadingPreset !== null}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-border bg-surface hover:bg-elevated font-semibold text-sm text-accent transition-colors disabled:opacity-60"
            >
              <Play className="w-4 h-4 text-secondary" aria-hidden="true" />
              {loadingPreset === "class10"
                ? "Loading Class 10 Demo..."
                : "Try Class 10 Explorer Demo (Ananya)"}
            </button>

            <button
              type="button"
              onClick={() => handleLoadDemo("engineering")}
              disabled={loadingPreset !== null}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-lg border border-border bg-elevated/70 hover:bg-elevated font-medium text-xs sm:text-sm text-foreground transition-colors disabled:opacity-60"
            >
              {loadingPreset === "engineering"
                ? "Loading..."
                : "Or Load 2nd-Yr Engineering Demo"}
            </button>

            {twin?.assessmentCompleted && (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-accent hover:underline"
              >
                Resume as {twin.displayName} →
              </Link>
            )}
          </div>

          {/* Core Modules Grid */}
          <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl border border-border bg-surface">
              <div className="w-9 h-9 rounded-lg bg-elevated flex items-center justify-center mb-3">
                <Compass className="w-5 h-5 text-accent" aria-hidden="true" />
              </div>
              <h2 className="font-semibold text-sm">1. Stream & Career Discovery</h2>
              <p className="mt-1.5 text-xs text-muted leading-relaxed">
                Exploratory framing for Class 10 & Intermediate plus deep pathways across Science, Medicine, Commerce, Law, Design, Tech, and Trades.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface">
              <div className="w-9 h-9 rounded-lg bg-elevated flex items-center justify-center mb-3">
                <GitBranch className="w-5 h-5 text-secondary" aria-hidden="true" />
              </div>
              <h2 className="font-semibold text-sm">2. DAG-Validated Roadmap</h2>
              <p className="mt-1.5 text-xs text-muted leading-relaxed">
                Cycle-checked milestones, 0-hour board-exam pauses, demonstrated competency tracking, and approval-gated revision diffs.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface">
              <div className="w-9 h-9 rounded-lg bg-elevated flex items-center justify-center mb-3">
                <FlaskConical className="w-5 h-5 text-accent" aria-hidden="true" />
              </div>
              <h2 className="font-semibold text-sm">3. What-If Scenario Lab</h2>
              <p className="mt-1.5 text-xs text-muted leading-relaxed">
                Simulate exam pauses, reduced study hours, or stream switches safely before touching your active plan.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface">
              <div className="w-9 h-9 rounded-lg bg-elevated flex items-center justify-center mb-3">
                <Radar className="w-5 h-5 text-secondary" aria-hidden="true" />
              </div>
              <h2 className="font-semibold text-sm">4. Verified Opportunity Radar</h2>
              <p className="mt-1.5 text-xs text-muted leading-relaxed">
                Primary-source scholarships (INSPIRE, NSP), exhibitions, hackathons, and fellowships with honest provenance labels.
              </p>
            </div>
          </div>

          {/* Grounding & Human Judgement Strip */}
          <div className="mt-10 p-4 rounded-xl border border-border bg-elevated/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-muted">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                <strong className="text-foreground">Factual Grounding & Validation Controls:</strong>{" "}
                Outputs are schema- and DAG-validated; unknown cycle dates stay{" "}
                <code className="px-1 py-0.5 rounded bg-surface">unknown</code>; deterministic exploration works even offline.
              </span>
            </div>
            <div className="flex items-start gap-2 shrink-0">
              <ShieldAlert className="w-4 h-4 text-accent shrink-0 mt-0.5" aria-hidden="true" />
              <span>Discuss stream and career choices with parents, teachers, and mentors.</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
