"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bot,
  GitPullRequest,
  Loader2,
  Send,
  Sparkles,
  User
} from "lucide-react";
import { AppShell } from "@/components/app-shell";
import { useCareerOps } from "@/components/providers/career-ops-provider";
import { calculateRoadmapProgress, STAGE_LABELS } from "@/lib/domain/career-engine";
import {
  buildOfflineDemoMentorReply,
  buildOfflineDemoRevisionProposal
} from "@/lib/domain/demo-profiles";
import { MentorMessage, SpecialistRole } from "@/types/career-ops";

const SPECIALIST_LABELS: Record<SpecialistRole, string> = {
  career_analyst: "Career Analyst",
  roadmap_architect: "Roadmap Architect",
  opportunity_analyst: "Opportunity Analyst",
  career_coach: "Career Coach",
  plan_reviewer: "Plan Reviewer"
};

const QUICK_PROMPTS = [
  "What is my highest-leverage Next Best Action this week?",
  "Explain my biggest skill gaps and how to close them on a free budget.",
  "My weekly study hours dropped to 6h due to semester exams—how should my plan adapt?",
  "Which opportunities should I prepare for now versus later?"
];

export default function MentorPage() {
  const router = useRouter();
  const { twin, isHydrating, aiStatus, updateTwin } = useCareerOps();

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  if (isHydrating || !twin) {
    return (
      <AppShell>
        <div className="py-16 flex items-center justify-center text-muted text-sm gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading Context-Aware AI Mentor...
        </div>
      </AppShell>
    );
  }

  const progress = calculateRoadmapProgress(twin.activeRoadmap);
  const selectedRec = twin.recommendations.find((r) => r.id === twin.selectedCareerId);

  const handleSend = async (customPrompt?: string) => {
    const text = (customPrompt ?? input).trim();
    if (!text || sending) return;
    setInput("");
    setSending(true);

    const userMsg: MentorMessage = {
      id: `msg-u-${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString()
    };

    try {
      const twinWithUserMsg = await updateTwin((prev) => ({
        ...prev,
        mentorMessages: [...prev.mentorMessages, userMsg]
      }));

      if (!aiStatus.verifiedLive) {
        const offlineReply = buildOfflineDemoMentorReply(text, twinWithUserMsg);
        const assistantMsg: MentorMessage = {
          id: `msg-a-${Date.now() + 1}`,
          role: "assistant",
          content: offlineReply.replyMarkdown,
          createdAt: new Date().toISOString(),
          specialistUsed: offlineReply.specialistUsed,
          detectedIntent: offlineReply.detectedIntent,
          keyTakeaways: offlineReply.keyTakeaways,
          suggestedNextSteps: offlineReply.suggestedNextSteps,
          suggestRoadmapRevisionReason: offlineReply.suggestRoadmapRevisionReason,
          sourceMode: "offline_demo_fallback"
        };
        await updateTwin((prev) => ({
          ...prev,
          mentorMessages: [...prev.mentorMessages, assistantMsg]
        }));
        return;
      }

      const res = await fetch("/api/ai/mentor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "chat",
          message: text,
          twin: twinWithUserMsg
        })
      });
      const data = await res.json();

      if (!res.ok) {
        const fallbackReply = buildOfflineDemoMentorReply(text, twinWithUserMsg);
        const assistantMsg: MentorMessage = {
          id: `msg-a-${Date.now() + 1}`,
          role: "assistant",
          content: `[Live Gemini unavailable: ${data.error ?? "API error"}]\n\n${fallbackReply.replyMarkdown}`,
          createdAt: new Date().toISOString(),
          specialistUsed: fallbackReply.specialistUsed,
          detectedIntent: fallbackReply.detectedIntent,
          keyTakeaways: fallbackReply.keyTakeaways,
          suggestedNextSteps: fallbackReply.suggestedNextSteps,
          suggestRoadmapRevisionReason: fallbackReply.suggestRoadmapRevisionReason,
          sourceMode: "offline_demo_fallback"
        };
        await updateTwin((prev) => ({
          ...prev,
          mentorMessages: [...prev.mentorMessages, assistantMsg]
        }));
        return;
      }

      const aiRes = data.response;
      const assistantMsg: MentorMessage = {
        id: `msg-a-${Date.now() + 1}`,
        role: "assistant",
        content: aiRes.replyMarkdown,
        createdAt: new Date().toISOString(),
        specialistUsed: aiRes.specialistUsed,
        detectedIntent: aiRes.detectedIntent,
        keyTakeaways: aiRes.keyTakeaways,
        suggestedNextSteps: aiRes.suggestedNextSteps,
        suggestRoadmapRevisionReason: aiRes.suggestRoadmapRevisionReason,
        sourceMode: "live_gemini"
      };

      await updateTwin((prev) => ({
        ...prev,
        mentorMessages: [...prev.mentorMessages, assistantMsg]
      }));
    } finally {
      setSending(false);
    }
  };

  const handleDraftProposalFromMentor = async (reason: string) => {
    if (!twin.activeRoadmap) {
      router.push("/discover");
      return;
    }
    const targetHours = Math.max(4, twin.activeRoadmap.weeklyHoursTarget - 4);
    const proposal = buildOfflineDemoRevisionProposal(
      twin.activeRoadmap,
      targetHours,
      reason
    );
    await updateTwin((prev) => ({
      ...prev,
      proposals: [proposal, ...prev.proposals],
      progressEvents: [
        {
          id: `evt-mentor-prop-${Date.now()}`,
          timestamp: new Date().toISOString(),
          type: "proposal_created",
          summary: `Drafted roadmap revision proposal from AI Mentor (${reason}).`
        },
        ...prev.progressEvents
      ]
    }));
    router.push("/roadmap");
  };

  return (
    <AppShell>
      <div className="space-y-5 max-w-4xl">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Personal AI Career Agent & Mentor
          </h1>
          <p className="text-sm text-muted mt-1">
            Central orchestrator routing your questions across 5 specialised capabilities grounded in your live Career Digital Twin.
          </p>
        </div>

        {/* Grounded Context Inspector Strip */}
        <div className="p-4 rounded-xl border border-border bg-surface text-xs grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <div className="text-muted">Active Twin</div>
            <div className="font-semibold truncate">{twin.displayName}</div>
            <div className="text-[11px] text-muted">
              {STAGE_LABELS[twin.assessment.educationStage]}
            </div>
          </div>
          <div>
            <div className="text-muted">Selected Direction</div>
            <div className="font-semibold truncate">
              {selectedRec?.careerName ?? twin.activeRoadmap?.careerGoal ?? "Exploring"}
            </div>
          </div>
          <div>
            <div className="text-muted">Roadmap Execution</div>
            <div className="font-semibold">
              {progress.completedTasks}/{progress.totalTasks} tasks ({progress.percentComplete}%)
            </div>
          </div>
          <div>
            <div className="text-muted">Weekly Time & Budget</div>
            <div className="font-semibold">
              {twin.assessment.weeklyHoursAvailable}h/wk ·{" "}
              {twin.assessment.learningBudget.replace(/_/g, " ")}
            </div>
          </div>
        </div>

        {/* Quick Prompts */}
        <div className="flex flex-wrap gap-2">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => handleSend(qp)}
              disabled={sending}
              className="px-3 py-1.5 rounded-full border border-border bg-surface hover:bg-elevated text-xs text-muted hover:text-foreground transition-colors text-left"
            >
              {qp}
            </button>
          ))}
        </div>

        {/* Conversation Feed */}
        <div className="p-4 sm:p-5 rounded-xl border border-border bg-surface min-h-[360px] max-h-[540px] overflow-y-auto space-y-4">
          {twin.mentorMessages.length === 0 ? (
            <div className="py-14 text-center space-y-2 text-muted text-xs">
              <Sparkles className="w-7 h-7 text-accent mx-auto mb-2" />
              <p className="font-medium text-foreground text-sm">
                Ask anything about your pathways, skill gaps, study schedule, or opportunities.
              </p>
              <p>
                Every answer inspects your Digital Twin context and respects approval guardrails.
              </p>
            </div>
          ) : (
            twin.mentorMessages.map((msg) => (
              <div
                key={msg.id}
                className={`p-4 rounded-xl border text-xs leading-relaxed space-y-3 ${
                  msg.role === "user"
                    ? "bg-elevated/60 border-border ml-6 sm:ml-16"
                    : "bg-background border-border mr-2 sm:mr-8"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold flex items-center gap-1.5">
                    {msg.role === "user" ? (
                      <>
                        <User className="w-3.5 h-3.5 text-muted" /> {twin.displayName}
                      </>
                    ) : (
                      <>
                        <Bot className="w-3.5 h-3.5 text-accent" />
                        Career Ops ·{" "}
                        {msg.specialistUsed
                          ? SPECIALIST_LABELS[msg.specialistUsed]
                          : "Orchestrator"}
                      </>
                    )}
                  </span>

                  {msg.role === "assistant" && msg.sourceMode && (
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                        msg.sourceMode === "live_gemini"
                          ? "bg-success-subtle text-success"
                          : "bg-warning-subtle text-warning"
                      }`}
                    >
                      {msg.sourceMode === "live_gemini"
                        ? "Live Gemini"
                        : "Offline Demo Fixture"}
                    </span>
                  )}
                </div>

                <div className="whitespace-pre-line text-foreground">{msg.content}</div>

                {msg.keyTakeaways && msg.keyTakeaways.length > 0 && (
                  <div className="p-3 rounded-lg bg-surface border border-border">
                    <div className="font-semibold mb-1">Key Takeaways</div>
                    <ul className="list-disc list-inside text-muted space-y-0.5">
                      {msg.keyTakeaways.map((kt, idx) => (
                        <li key={idx}>{kt}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {msg.suggestedNextSteps && msg.suggestedNextSteps.length > 0 && (
                  <div>
                    <span className="font-semibold">Suggested Actions: </span>
                    <span className="text-muted">
                      {msg.suggestedNextSteps.join(" · ")}
                    </span>
                  </div>
                )}

                {msg.suggestRoadmapRevisionReason && twin.activeRoadmap && (
                  <div className="pt-2 border-t border-border flex items-center justify-between gap-3">
                    <span className="text-warning font-medium">
                      Suggested Revision Trigger: {msg.suggestRoadmapRevisionReason}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleDraftProposalFromMentor(msg.suggestRoadmapRevisionReason!)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-accent-foreground font-medium shrink-0"
                    >
                      <GitPullRequest className="w-3.5 h-3.5" />
                      Draft Proposal for Approval
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Message Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSend();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask your AI Career Mentor (grounded in your profile & roadmap)..."
            className="flex-1 px-4 py-3 rounded-xl border border-border bg-surface text-sm"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-accent text-accent-foreground text-sm font-medium disabled:opacity-50"
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            Send
          </button>
        </form>
      </div>
    </AppShell>
  );
}
