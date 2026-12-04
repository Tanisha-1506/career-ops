import { openDB, IDBPDatabase } from "idb";
import { CareerDigitalTwin } from "@/types/forge";
import {
  AssessmentDataSchema,
  CareerDigitalTwinSchema
} from "@/lib/validation/schemas";
import { createEmptyDigitalTwin } from "@/lib/domain/career-engine";
import { generateDeterministicRoadmap } from "@/lib/domain/intelligence";

const DB_NAME = "forge-digital-twin-db";
const DB_VERSION = 2;
const STORE_TWINS = "twins";
const STORE_META = "meta";
const STORE_QUARANTINE = "quarantine";
const ACTIVE_PROFILE_KEY = "activeProfileId";

// Safe in-memory fallback for Node/SSR test environments where IndexedDB is absent
const memoryTwins = new Map<string, CareerDigitalTwin>();
const memoryMeta = new Map<string, string>();
const memoryQuarantine = new Map<string, unknown>();

function isIndexedDBAvailable(): boolean {
  return typeof window !== "undefined" && typeof window.indexedDB !== "undefined";
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDB(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_TWINS)) {
          db.createObjectStore(STORE_TWINS, { keyPath: "profileId" });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META);
        }
        if (!db.objectStoreNames.contains(STORE_QUARANTINE)) {
          db.createObjectStore(STORE_QUARANTINE);
        }
      }
    });
  }
  return dbPromise;
}

/**
 * Safely migrates v1 Digital Twin records to v2 and salvages valid fields
 * from partially corrupted records without silently discarding student progress.
 */
export function migrateAndRecoverTwin(
  raw: unknown,
  fallbackProfileId: string
): { twin: CareerDigitalTwin; recoveredFromCorruption: boolean } {
  const direct = CareerDigitalTwinSchema.safeParse(raw);
  if (direct.success) {
    const data = direct.data;
    // Derive demonstratedCompetencies from existing verified skills if migrating from v1
    const migratedCompetencies =
      data.demonstratedCompetencies.length > 0
        ? data.demonstratedCompetencies
        : data.assessment.existingSkills
            .filter((s) => s.verifiedByMilestone)
            .map((s) => ({
              skill: s.name,
              milestoneId: s.evidenceMilestoneId ?? "migrated-v1",
              milestoneTitle: "Completed Roadmap Milestone",
              verifiedAt: data.updatedAt
            }));

    // Automatically upgrade untouched legacy 2-phase deterministic roadmaps to 4-phase roadmaps
    let upgradedRoadmap = data.activeRoadmap;
    if (
      upgradedRoadmap &&
      upgradedRoadmap.phases.length < 4 &&
      upgradedRoadmap.sourceMode !== "live_gemini"
    ) {
      const anyTaskCompleted = upgradedRoadmap.phases.some((p) =>
        p.milestones.some((m) => m.tasks.some((t) => t.completed))
      );
      if (!anyTaskCompleted) {
        upgradedRoadmap = generateDeterministicRoadmap(
          upgradedRoadmap.careerGoal,
          data.assessment,
          upgradedRoadmap.domain
        );
      }
    }

    return {
      twin: {
        ...data,
        schemaVersion: 2,
        activeRoadmap: upgradedRoadmap,
        demonstratedCompetencies: migratedCompetencies
      },
      recoveredFromCorruption: false
    };
  }

  // Partial salvage when stored object has corrupted fields
  const obj = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const salvagedName =
    typeof obj.displayName === "string" && obj.displayName.trim().length > 0
      ? obj.displayName.trim().slice(0, 80)
      : "Recovered Explorer";

  const base = createEmptyDigitalTwin(fallbackProfileId, salvagedName);
  const parsedAssessment = AssessmentDataSchema.safeParse(obj.assessment);
  const now = new Date().toISOString();

  const recovered: CareerDigitalTwin = {
    ...base,
    assessmentCompleted:
      typeof obj.assessmentCompleted === "boolean"
        ? obj.assessmentCompleted
        : parsedAssessment.success,
    assessment: parsedAssessment.success ? parsedAssessment.data : base.assessment,
    progressEvents: [
      {
        id: `evt-recover-${Date.now()}`,
        timestamp: now,
        type: "twin_recovered",
        summary:
          "Recovered valid profile fields after detecting schema corruption; original raw snapshot quarantined safely."
      },
      ...base.progressEvents
    ]
  };

  return { twin: recovered, recoveredFromCorruption: true };
}

export async function getActiveProfileId(): Promise<string> {
  if (!isIndexedDBAvailable()) {
    return memoryMeta.get(ACTIVE_PROFILE_KEY) ?? "default-student";
  }
  const db = await getDB();
  const saved = await db.get(STORE_META, ACTIVE_PROFILE_KEY);
  return typeof saved === "string" && saved.length > 0 ? saved : "default-student";
}

export async function setActiveProfileId(profileId: string): Promise<void> {
  if (!isIndexedDBAvailable()) {
    memoryMeta.set(ACTIVE_PROFILE_KEY, profileId);
    return;
  }
  const db = await getDB();
  await db.put(STORE_META, profileId, ACTIVE_PROFILE_KEY);
}

export async function loadDigitalTwin(profileId?: string): Promise<CareerDigitalTwin> {
  const targetId = profileId ?? (await getActiveProfileId());

  if (!isIndexedDBAvailable()) {
    const existing = memoryTwins.get(targetId);
    if (existing) {
      const { twin, recoveredFromCorruption } = migrateAndRecoverTwin(existing, targetId);
      if (recoveredFromCorruption) {
        memoryQuarantine.set(`${targetId}:${Date.now()}`, existing);
        memoryTwins.set(targetId, twin);
      }
      return twin;
    }
    const fresh = createEmptyDigitalTwin(targetId);
    memoryTwins.set(targetId, fresh);
    return fresh;
  }

  const db = await getDB();
  const raw = await db.get(STORE_TWINS, targetId);
  if (raw !== undefined) {
    const { twin, recoveredFromCorruption } = migrateAndRecoverTwin(raw, targetId);
    if (recoveredFromCorruption) {
      await db.put(STORE_QUARANTINE, raw, `${targetId}:${Date.now()}`);
      await db.put(STORE_TWINS, twin);
    }
    return twin;
  }

  const fresh = createEmptyDigitalTwin(targetId);
  await db.put(STORE_TWINS, fresh);
  await setActiveProfileId(targetId);
  return fresh;
}

export async function saveDigitalTwin(twin: CareerDigitalTwin): Promise<CareerDigitalTwin> {
  const updated: CareerDigitalTwin = {
    ...twin,
    schemaVersion: 2,
    updatedAt: new Date().toISOString()
  };
  const validated = CareerDigitalTwinSchema.parse(updated);

  if (!isIndexedDBAvailable()) {
    memoryTwins.set(validated.profileId, validated);
    memoryMeta.set(ACTIVE_PROFILE_KEY, validated.profileId);
    return validated;
  }

  const db = await getDB();
  await db.put(STORE_TWINS, validated);
  await setActiveProfileId(validated.profileId);
  return validated;
}

export async function injectRawRecordForTesting(
  profileId: string,
  corruptedPayload: unknown
): Promise<void> {
  if (!isIndexedDBAvailable()) {
    memoryTwins.set(profileId, corruptedPayload as CareerDigitalTwin);
    return;
  }
  const db = await getDB();
  await db.put(STORE_TWINS, corruptedPayload, profileId);
}

export async function getQuarantineCount(): Promise<number> {
  if (!isIndexedDBAvailable()) {
    return memoryQuarantine.size;
  }
  const db = await getDB();
  return (await db.getAllKeys(STORE_QUARANTINE)).length;
}

export async function listProfiles(): Promise<
  Array<{ profileId: string; displayName: string; isDemoProfile: boolean; updatedAt: string }>
> {
  if (!isIndexedDBAvailable()) {
    return Array.from(memoryTwins.values()).map((t) => ({
      profileId: t.profileId,
      displayName: t.displayName,
      isDemoProfile: t.isDemoProfile,
      updatedAt: t.updatedAt
    }));
  }

  const db = await getDB();
  const all = await db.getAll(STORE_TWINS);
  return all.map((t) => ({
    profileId: String(t.profileId),
    displayName: String(t.displayName ?? t.profileId),
    isDemoProfile: Boolean(t.isDemoProfile),
    updatedAt: String(t.updatedAt ?? "")
  }));
}

export async function deleteProfileData(profileId: string): Promise<void> {
  if (!isIndexedDBAvailable()) {
    memoryTwins.delete(profileId);
    if (memoryMeta.get(ACTIVE_PROFILE_KEY) === profileId) {
      memoryMeta.set(ACTIVE_PROFILE_KEY, "default-student");
    }
    return;
  }

  const db = await getDB();
  await db.delete(STORE_TWINS, profileId);
  const currentActive = await getActiveProfileId();
  if (currentActive === profileId) {
    await setActiveProfileId("default-student");
  }
}

export async function clearAllLocalData(): Promise<void> {
  if (!isIndexedDBAvailable()) {
    memoryTwins.clear();
    memoryMeta.clear();
    memoryQuarantine.clear();
    return;
  }

  const db = await getDB();
  await db.clear(STORE_TWINS);
  await db.clear(STORE_META);
  await db.clear(STORE_QUARANTINE);
}
