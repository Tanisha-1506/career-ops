"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { CareerDigitalTwin } from "@/types/career-ops";
import {
  clearAllLocalData,
  deleteProfileData,
  listProfiles,
  loadDigitalTwin,
  saveDigitalTwin,
  setActiveProfileId
} from "@/lib/db/twin-store";
import { createEmptyDigitalTwin } from "@/lib/domain/career-engine";
import { createDemoStudentTwin } from "@/lib/domain/demo-profiles";

export type AIStatusInfo = {
  checked: boolean;
  configured: boolean;
  verifiedLive: boolean;
  selectedModel: string | null;
  availableModels: string[];
  searchGroundingEnabled: boolean;
  message: string;
};

type ProfileSummary = {
  profileId: string;
  displayName: string;
  isDemoProfile: boolean;
  updatedAt: string;
};

type CareerOpsContextValue = {
  twin: CareerDigitalTwin | null;
  isHydrating: boolean;
  theme: "dark" | "light";
  toggleTheme: () => void;
  setThemeExplicit: (mode: "dark" | "light") => void;
  aiStatus: AIStatusInfo;
  refreshAIStatus: () => Promise<void>;
  profiles: ProfileSummary[];
  updateTwin: (updater: (prev: CareerDigitalTwin) => CareerDigitalTwin) => Promise<CareerDigitalTwin>;
  replaceTwin: (nextTwin: CareerDigitalTwin) => Promise<CareerDigitalTwin>;
  loadDemoProfile: (preset?: "class10" | "engineering" | "commerce") => Promise<CareerDigitalTwin>;
  switchProfile: (profileId: string) => Promise<void>;
  createNewGuestProfile: (displayName: string) => Promise<CareerDigitalTwin>;
  deleteCurrentProfile: () => Promise<void>;
  wipeAllProfiles: () => Promise<void>;
};

const CareerOpsContext = createContext<CareerOpsContextValue | null>(null);

export function CareerOpsProvider({ children }: { children: React.ReactNode }) {
  const [twin, setTwin] = useState<CareerDigitalTwin | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);
  // Warm Off-White Light mode (#F8F9FA) is the primary default per 60-30-10 design system
  const [theme, setTheme] = useState<"dark" | "light">("light");
  const [profiles, setProfiles] = useState<ProfileSummary[]>([]);
  const [aiStatus, setAiStatus] = useState<AIStatusInfo>({
    checked: false,
    configured: false,
    verifiedLive: false,
    selectedModel: null,
    availableModels: [],
    searchGroundingEnabled: false,
    message: "Checking Gemini server status..."
  });

  const applyThemeClass = useCallback((mode: "dark" | "light") => {
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", mode === "dark");
    }
  }, []);

  const refreshProfiles = useCallback(async () => {
    const all = await listProfiles();
    setProfiles(all);
  }, []);

  const refreshAIStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/status", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed status check");
      const data = await res.json();
      setAiStatus({
        checked: true,
        configured: Boolean(data.configured),
        verifiedLive: Boolean(data.verifiedLive),
        selectedModel: data.selectedModel ?? null,
        availableModels: Array.isArray(data.availableModels) ? data.availableModels : [],
        searchGroundingEnabled: Boolean(data.searchGroundingEnabled),
        message: String(data.message ?? "")
      });
    } catch {
      setAiStatus({
        checked: true,
        configured: false,
        verifiedLive: false,
        selectedModel: null,
        availableModels: [],
        searchGroundingEnabled: false,
        message: "Unable to verify Gemini API status."
      });
    }
  }, []);

  useEffect(() => {
    const storedTheme =
      typeof window !== "undefined"
        ? (window.localStorage.getItem("career-ops-theme") as "dark" | "light" | null)
        : null;
    const initialTheme = storedTheme === "dark" ? "dark" : "light";
    setTheme(initialTheme);
    applyThemeClass(initialTheme);

    (async () => {
      try {
        const loaded = await loadDigitalTwin();
        setTwin(loaded);
        await refreshProfiles();
      } finally {
        setIsHydrating(false);
      }
    })();

    void refreshAIStatus();
  }, [applyThemeClass, refreshAIStatus, refreshProfiles]);

  const setThemeExplicit = useCallback(
    (mode: "dark" | "light") => {
      setTheme(mode);
      applyThemeClass(mode);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("career-ops-theme", mode);
      }
    },
    [applyThemeClass]
  );

  const toggleTheme = useCallback(() => {
    setThemeExplicit(theme === "dark" ? "light" : "dark");
  }, [setThemeExplicit, theme]);

  const updateTwin = useCallback(
    async (updater: (prev: CareerDigitalTwin) => CareerDigitalTwin) => {
      const base = twin ?? (await loadDigitalTwin());
      const next = updater(base);
      const saved = await saveDigitalTwin(next);
      setTwin(saved);
      await refreshProfiles();
      return saved;
    },
    [refreshProfiles, twin]
  );

  const replaceTwin = useCallback(
    async (nextTwin: CareerDigitalTwin) => {
      const saved = await saveDigitalTwin(nextTwin);
      setTwin(saved);
      await refreshProfiles();
      return saved;
    },
    [refreshProfiles]
  );

  const loadDemoProfile = useCallback(
    async (preset: "class10" | "engineering" | "commerce" = "class10") => {
      const demoTwin = createDemoStudentTwin(preset);
      await setActiveProfileId(demoTwin.profileId);
      const saved = await saveDigitalTwin(demoTwin);
      setTwin(saved);
      await refreshProfiles();
      return saved;
    },
    [refreshProfiles]
  );

  const switchProfile = useCallback(
    async (profileId: string) => {
      await setActiveProfileId(profileId);
      const loaded = await loadDigitalTwin(profileId);
      setTwin(loaded);
      await refreshProfiles();
    },
    [refreshProfiles]
  );

  const createNewGuestProfile = useCallback(
    async (displayName: string) => {
      const cleanName = displayName.trim() || "Guest Explorer";
      const id = `guest-${Date.now()}`;
      const fresh = createEmptyDigitalTwin(id, cleanName);
      await setActiveProfileId(id);
      const saved = await saveDigitalTwin(fresh);
      setTwin(saved);
      await refreshProfiles();
      return saved;
    },
    [refreshProfiles]
  );

  const deleteCurrentProfile = useCallback(async () => {
    if (!twin) return;
    await deleteProfileData(twin.profileId);
    const fallback = await loadDigitalTwin("default-student");
    setTwin(fallback);
    await refreshProfiles();
  }, [refreshProfiles, twin]);

  const wipeAllProfiles = useCallback(async () => {
    await clearAllLocalData();
    const fresh = createEmptyDigitalTwin("default-student", "Explorer");
    const saved = await saveDigitalTwin(fresh);
    setTwin(saved);
    await refreshProfiles();
  }, [refreshProfiles]);

  return (
    <CareerOpsContext.Provider
      value={{
        twin,
        isHydrating,
        theme,
        toggleTheme,
        setThemeExplicit,
        aiStatus,
        refreshAIStatus,
        profiles,
        updateTwin,
        replaceTwin,
        loadDemoProfile,
        switchProfile,
        createNewGuestProfile,
        deleteCurrentProfile,
        wipeAllProfiles
      }}
    >
      {children}
    </CareerOpsContext.Provider>
  );
}

export function useCareerOps() {
  const ctx = useContext(CareerOpsContext);
  if (!ctx) {
    throw new Error("useCareerOps must be used inside CareerOpsProvider");
  }
  return ctx;
}
