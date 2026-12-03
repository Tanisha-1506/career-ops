"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  LayoutDashboard,
  Map,
  Menu,
  Moon,
  Radar,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  UserCircle2,
  X,
  Zap
} from "lucide-react";
import { useCareerOps } from "@/components/providers/career-ops-provider";
import { computeMomentumStats } from "@/lib/domain/career-engine";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/roadmap", label: "Roadmap", icon: Map },
  { href: "/opportunities", label: "Opportunities", icon: Radar },
  { href: "/mentor", label: "AI Mentor", icon: Sparkles },
  { href: "/profile", label: "My Profile", icon: UserCircle2 },
  { href: "/settings", label: "Settings", icon: Settings }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { twin, theme, toggleTheme, aiStatus } = useCareerOps();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const momentum = twin ? computeMomentumStats(twin) : null;
  const pendingProposalsCount =
    twin?.proposals.filter((p) => p.status === "pending").length ?? 0;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-surface border-r border-border">
        <div className="p-5 flex items-center justify-between border-b border-border">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-accent-foreground font-bold text-sm">
              CO
            </div>
            <div>
              <div className="font-semibold tracking-tight text-sm leading-none">
                Career Ops
              </div>
              <div className="text-[11px] text-muted mt-1">
                Your future. One step ahead.
              </div>
            </div>
          </Link>
        </div>

        {/* Active Twin Summary Pill */}
        {twin && (
          <div className="px-4 py-3 border-b border-border bg-elevated/40">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium truncate max-w-[140px]" title={twin.displayName}>
                {twin.displayName}
              </span>
              {twin.isDemoProfile && (
                <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-accent-subtle text-accent">
                  DEMO
                </span>
              )}
            </div>
            {momentum && (
              <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                <span className="flex items-center gap-1">
                  <Zap className="w-3 h-3 text-accent" />
                  Lvl {momentum.level} · {momentum.xp} XP
                </span>
                <span>{momentum.clarityScoreLabel}</span>
              </div>
            )}
          </div>
        )}

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted hover:text-foreground hover:bg-elevated"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.href === "/roadmap" && pendingProposalsCount > 0 && (
                  <span
                    className={`px-1.5 py-0.5 text-[10px] font-semibold rounded-full ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-warning-subtle text-warning"
                    }`}
                  >
                    {pendingProposalsCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Status & Theme Footer */}
        <div className="p-4 border-t border-border space-y-3 text-xs">
          <div className="p-2.5 rounded-lg bg-elevated/60 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-medium flex items-center gap-1.5">
                <span
                  className={`w-2 h-2 rounded-full ${
                    aiStatus.verifiedLive ? "bg-success" : "bg-warning"
                  }`}
                />
                {aiStatus.verifiedLive ? "Gemini Live" : "AI Key Missing"}
              </span>
              {aiStatus.selectedModel && (
                <span className="text-[10px] text-muted font-mono truncate max-w-[95px]">
                  {aiStatus.selectedModel}
                </span>
              )}
            </div>
            <div className="flex items-start gap-1.5 text-[11px] text-muted leading-snug">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5 text-muted" />
              <span>Stored locally in this browser (IndexedDB).</span>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <Link
              href="/onboarding"
              className="text-xs font-medium text-accent hover:underline"
            >
              Retake / Edit Assessment
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="p-2 rounded-lg border border-border bg-background hover:bg-elevated text-foreground transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3 bg-surface border-b border-border">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-accent flex items-center justify-center text-accent-foreground font-bold text-xs">
            CO
          </div>
          <span className="font-semibold text-sm">Career Ops</span>
        </Link>

        <div className="flex items-center gap-2">
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
              aiStatus.verifiedLive
                ? "bg-success-subtle text-success"
                : "bg-warning-subtle text-warning"
            }`}
          >
            {aiStatus.verifiedLive ? "Live AI" : "Offline Ready"}
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle colour theme"
            className="p-2 rounded-lg border border-border bg-background"
          >
            {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="p-2 rounded-lg border border-border bg-background"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile Slide-Down Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-x-0 top-[57px] z-20 bg-surface border-b border-border shadow-lg p-4 space-y-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium ${
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted hover:text-foreground hover:bg-elevated"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.href === "/roadmap" && pendingProposalsCount > 0 && (
                  <span className="px-2 py-0.5 text-xs rounded-full bg-warning-subtle text-warning">
                    {pendingProposalsCount}
                  </span>
                )}
              </Link>
            );
          })}
          <div className="pt-2 border-t border-border flex items-center justify-between text-xs text-muted">
            <span>Browser-local Digital Twin storage</span>
            <Link
              href="/onboarding"
              onClick={() => setMobileMenuOpen(false)}
              className="text-accent font-medium"
            >
              Assessment
            </Link>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
