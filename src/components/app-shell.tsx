"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Compass,
  FlaskConical,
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
import { useForge } from "@/components/providers/forge-provider";
import { computeMomentumStats } from "@/lib/domain/career-engine";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Command Centre", icon: LayoutDashboard },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/roadmap", label: "Roadmap", icon: Map },
  { href: "/scenarios", label: "Scenario Lab", icon: FlaskConical },
  { href: "/opportunities", label: "Opportunities", icon: Radar },
  { href: "/mentor", label: "AI Mentor", icon: Sparkles },
  { href: "/profile", label: "Digital Twin", icon: UserCircle2 },
  { href: "/settings", label: "Settings", icon: Settings }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { twin, theme, toggleTheme, aiStatus } = useForge();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const momentum = twin ? computeMomentumStats(twin) : null;
  const pendingProposalsCount =
    twin?.proposals.filter((p) => p.status === "pending").length ?? 0;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-foreground">
      {/* WCAG 2.2 AA Skip to Main Content Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-lg focus:bg-accent focus:text-accent-foreground focus:font-semibold focus:text-sm"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-surface border-r border-border">
        <div className="p-5 flex items-center justify-between border-b border-border">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 rounded-xl bg-accent flex items-center justify-center text-accent-foreground shadow-sm">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-5 h-5"
                aria-hidden="true"
              >
                <path d="M4 10h12a4 4 0 0 0 4-4H7L4 10Z" />
                <path d="M9 10v5a2 2 0 0 1-2 2H5v3h14v-3h-2a2 2 0 0 1-2-2v-5" />
                <path d="m17 3 1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z" />
              </svg>
            </div>
            <div>
              <div className="font-bold tracking-tight text-lg leading-none text-foreground">
                Forge
              </div>
              <div className="text-[11px] text-muted mt-1">
                Your future. One step ahead.
              </div>
            </div>
          </Link>
        </div>

        {/* Active Twin Summary Pill */}
        {twin && (
          <div className="px-4 py-3 border-b border-border bg-elevated/70">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold truncate" title={twin.displayName}>
                {twin.displayName}
              </span>
              {twin.isDemoProfile && (
                <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded bg-cta-subtle text-cta-text shrink-0">
                  DEMO
                </span>
              )}
            </div>
            {momentum && (
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted">
                <span className="flex items-center gap-1 font-medium text-foreground">
                  <Zap className="w-3 h-3 text-secondary" aria-hidden="true" />
                  Lvl {momentum.level} · {momentum.xp} XP
                </span>
                <span>{momentum.clarityScoreLabel}</span>
              </div>
            )}
          </div>
        )}

        <nav
          className="flex-1 px-3 py-4 space-y-1 overflow-y-auto"
          aria-label="Primary Navigation"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors min-h-[42px] ${
                  active
                    ? "bg-accent text-accent-foreground"
                    : "text-muted hover:text-foreground hover:bg-elevated"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </span>
                {item.href === "/roadmap" && pendingProposalsCount > 0 && (
                  <span
                    aria-label={`${pendingProposalsCount} pending roadmap proposals`}
                    className={`px-1.5 py-0.5 text-[10px] font-semibold rounded-full ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-cta-subtle text-cta-text"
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
          <div className="p-2.5 rounded-lg bg-elevated/80 space-y-1.5" role="status" aria-live="polite">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className={`w-2 h-2 rounded-full ${
                    aiStatus.verifiedLive ? "bg-success" : "bg-secondary"
                  }`}
                />
                {aiStatus.verifiedLive ? "Gemini Live" : "Deterministic Offline"}
              </span>
              {aiStatus.selectedModel && (
                <span className="text-[10px] text-muted font-mono truncate max-w-[95px]">
                  {aiStatus.selectedModel}
                </span>
              )}
            </div>
            <div className="flex items-start gap-1.5 text-[11px] text-muted leading-snug">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Private browser-local Digital Twin (IndexedDB).</span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <Link
              href="/onboarding"
              className="px-3 py-2 rounded-lg bg-cta text-cta-foreground font-semibold text-xs hover:opacity-95 transition-opacity"
            >
              Assessment
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              className="p-2.5 rounded-lg border border-border bg-background hover:bg-elevated text-foreground transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Moon className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header (320px+ wrap-safe) */}
      <header className="lg:hidden sticky top-0 z-30 flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-surface border-b border-border">
        <Link href="/" className="flex items-center gap-2.5 min-h-[40px]">
          <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-accent-foreground shadow-sm">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4"
              aria-hidden="true"
            >
              <path d="M4 10h12a4 4 0 0 0 4-4H7L4 10Z" />
              <path d="M9 10v5a2 2 0 0 1-2 2H5v3h14v-3h-2a2 2 0 0 1-2-2v-5" />
              <path d="m17 3 1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2Z" />
            </svg>
          </div>
          <span className="font-bold text-base tracking-tight">Forge</span>
        </Link>

        <div className="flex items-center gap-1.5">
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
              aiStatus.verifiedLive
                ? "bg-success-subtle text-success"
                : "bg-elevated text-foreground"
            }`}
          >
            {aiStatus.verifiedLive ? "Live AI" : "Offline Engine"}
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            className="p-2 rounded-lg border border-border bg-background min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            {theme === "dark" ? (
              <Sun className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            className="p-2 rounded-lg border border-border bg-background min-w-[40px] min-h-[40px] flex items-center justify-center"
          >
            {mobileMenuOpen ? (
              <X className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Menu className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </header>

      {/* Accessible Mobile Drawer + Backdrop */}
      {mobileMenuOpen && (
        <>
          <div
            className="lg:hidden fixed inset-0 top-[57px] z-10 bg-black/30"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile Navigation"
            className="lg:hidden fixed inset-x-0 top-[57px] z-20 bg-surface border-b border-border shadow-lg p-4 space-y-1.5 max-h-[calc(100vh-57px)] overflow-y-auto"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium min-h-[44px] ${
                    active
                      ? "bg-accent text-accent-foreground"
                      : "text-muted hover:text-foreground hover:bg-elevated"
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    {item.label}
                  </span>
                  {item.href === "/roadmap" && pendingProposalsCount > 0 && (
                    <span className="px-2 py-0.5 text-xs rounded-full bg-cta-subtle text-cta-text font-semibold">
                      {pendingProposalsCount}
                    </span>
                  )}
                </Link>
              );
            })}
            <div className="pt-3 border-t border-border flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span>Local Digital Twin storage</span>
              <Link
                href="/onboarding"
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-1.5 rounded-lg bg-cta text-cta-foreground font-semibold"
              >
                Start / Edit Assessment
              </Link>
            </div>
          </div>
        </>
      )}

      {/* Main Content Area */}
      <main id="main-content" tabIndex={-1} className="flex-1 lg:pl-64 outline-none">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </div>
      </main>
    </div>
  );
}
