import { openDB, IDBPDatabase } from "idb";
import { CareerDigitalTwin } from "@/types/career-ops";
import { CareerDigitalTwinSchema } from "@/lib/validation/schemas";
import { createEmptyDigitalTwin } from "@/lib/domain/career-engine";

const DB_NAME = "career-ops-digital-twin-db";
const DB_VERSION = 1;
const STORE_TWINS = "twins";
const STORE_META = "meta";
const ACTIVE_PROFILE_KEY = "activeProfileId";

// Safe in-memory fallback for Node/Vitest/SSR environments where IndexedDB is absent
const memoryTwins = new Map<string, CareerDigitalTwin>();
const memoryMeta = new Map<string, string>();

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
      }
    });
  }
  return dbPromise;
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
    if (existing) return existing;
    const fresh = createEmptyDigitalTwin(targetId);
    memoryTwins.set(targetId, fresh);
    return fresh;
  }

  const db = await getDB();
  const raw = await db.get(STORE_TWINS, targetId);
  if (raw) {
    const parsed = CareerDigitalTwinSchema.safeParse(raw);
    if (parsed.success) {
      return parsed.data;
    }
  }

  const fresh = createEmptyDigitalTwin(targetId);
  await db.put(STORE_TWINS, fresh);
  await setActiveProfileId(targetId);
  return fresh;
}

export async function saveDigitalTwin(twin: CareerDigitalTwin): Promise<CareerDigitalTwin> {
  const updated: CareerDigitalTwin = {
    ...twin,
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
    return;
  }

  const db = await getDB();
  await db.clear(STORE_TWINS);
  await db.clear(STORE_META);
}
