"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  GitBranch,
  Layers,
  Moon,
  Play,
  Radar,
  ShieldAlert,
  Sparkles,
  Sun
} from "lucide-react";
import { useCareerOps } from "@/components/providers/career-ops-provider";

export default function LandingPage() {
  const router = useRouter();
  const { twin, theme, toggleTheme, aiStatus, loadDemoProfile } = useCareerOps();
  const [loadingDemo, setLoadingDemo] = useState(false);

  const handleLoadDemo = async () => {
    setLoadingDemo(true);
    try {
      await loadDemoProfile();
      router.push("/discover");
    } finally {
      setLoadingDemo(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border bg-surface/80 backdrop-blur-sm sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-accent-foreground font-bold text-sm">
              CO
            </div>
            <div>
              <span className="font-semibold tracking-tight text-sm">Career Ops</span>
              <span className="hidden sm:inline text-xs text-muted ml-2">
                Personal AI Career Operating System
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                aiStatus.verifiedLive
                  ? "bg-success-subtle text-success"
                  : "bg-warning-subtle text-warning"
              }`}
            >
              {aiStatus.verifiedLive
                ? `Gemini Live (${aiStatus.selectedModel})`
                : "Offline Demo Ready · Add GEMINI_API_KEY for Live AI"}
            </span>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Switch theme"
              className="p-2 rounded-lg border border-border bg-background hover:bg-elevated transition-colors"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Link
              href="/dashboard"
              className="px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium bg-elevated hover:bg-border transition-colors"
            >
              Command Centre
            </Link>
          </div>
        </div>
      </header>

      {/* Main Hero */}
      <main className="flex-1">
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-14 pb-12 sm:pt-20 sm:pb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-border bg-surface text-xs text-muted mb-6">
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>Your future. One step ahead.</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight max-w-3xl">
            From career confusion to an adaptive, verifiable execution plan.
          </h1>

          <p className="mt-5 text-base sm:text-lg text-muted max-w-2xl leading-relaxed">
            Career Ops maintains a persistent <strong className="text-foreground">Career Digital Twin</strong> across Class 10, Intermediate, Undergraduate, and Early-Career stages—combining structured assessment, Gemini reasoning, prerequisite-checked roadmaps, human-approved plan revisions, and source-verified opportunities.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <Link
              href="/onboarding"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-accent text-accent-foreground font-medium text-sm hover:opacity-95 transition-opacity"
            >
              Start Personalised Assessment
              <ArrowRight className="w-4 h-4" />
            </Link>

            <button
              type="button"
              onClick={handleLoadDemo}
              disabled={loadingDemo}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-border bg-surface hover:bg-elevated font-medium text-sm transition-colors disabled:opacity-60"
            >
              <Play className="w-4 h-4 text-accent" />
              {loadingDemo
                ? "Loading Demo Profile..."
                : "Load Labelled Demo Student (2nd-Yr Eng)"}
            </button>

            {twin?.assessmentCompleted && (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-lg text-sm font-medium text-muted hover:text-foreground"
              >
                Continue as {twin.displayName} →
              </Link>
            )}
          </div>

          {/* Core Modules Grid */}
          <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-xl border border-border bg-surface">
              <Compass className="w-5 h-5 text-accent mb-3" />
              <h2 className="font-semibold text-sm">1. Career Discovery</h2>
              <p className="mt-1.5 text-xs text-muted leading-relaxed">
                Multi-domain pathway exploration across Tech, Medicine, Commerce, Law, Science, Design, and Vocational tracks—never fake aptitude scores.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface">
              <GitBranch className="w-5 h-5 text-success mb-3" />
              <h2 className="font-semibold text-sm">2. Adaptive Roadmap</h2>
              <p className="mt-1.5 text-xs text-muted leading-relaxed">
                Phased milestones with deterministic prerequisites, realistic weekly hour budgets, version history, and human-approved revision diffs.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface">
              <Radar className="w-5 h-5 text-accent mb-3" />
              <h2 className="font-semibold text-sm">3. Opportunity Radar</h2>
              <p className="mt-1.5 text-xs text-muted leading-relaxed">
                Deterministic eligibility checks, strict provenance badges distinguishing verified portals from samples, and roadmap prep proposals.
              </p>
            </div>

            <div className="p-5 rounded-xl border border-border bg-surface">
              <Layers className="w-5 h-5 text-success mb-3" />
              <h2 className="font-semibold text-sm">4. AI Career Agent</h2>
              <p className="mt-1.5 text-xs text-muted leading-relaxed">
                Five specialised capabilities grounded in your persistent Career Digital Twin to generate weekly action plans and contextual coaching.
              </p>
            </div>
          </div>

          {/* Integrity & Privacy Strip */}
          <div className="mt-10 p-4 rounded-xl border border-border bg-surface/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-muted">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-success shrink-0 mt-0.5" />
              <span>
                <strong className="text-foreground">Zero-Hallucination Guardrails:</strong>{" "}
                All AI outputs are schema-validated; unknown opportunity deadlines stay explicitly{" "}
                <code className="px-1 py-0.5 rounded bg-elevated">unknown</code>; major plan revisions always require your approval.
              </span>
            </div>
            <div className="flex items-start gap-2 shrink-0">
              <ShieldAlert className="w-4 h-4 text-accent shrink-0 mt-0.5" />
              <span>Major career decisions should involve informed human judgement.</span>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
