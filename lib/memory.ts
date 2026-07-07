import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { UserSession, TripPreferences } from "./types";

export const SESSION_COOKIE = "atlas_session";

const DATA_DIR = path.join(process.cwd(), "data", "users");

// Cookie value is client-controlled, so it must be validated as a UUID
// before it ever touches a filesystem path (blocks path traversal).
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidSessionId(id: string | undefined | null): id is string {
  return !!id && UUID_RE.test(id);
}

function sessionPath(sessionId: string): string {
  return path.join(DATA_DIR, `${sessionId}.json`);
}

function emptySession(sessionId: string): UserSession {
  const now = new Date().toISOString();
  return {
    sessionId,
    createdAt: now,
    updatedAt: now,
    messages: [],
    preferences: {},
    itinerary: null,
  };
}

export function createSessionId(): string {
  return randomUUID();
}

export function loadSession(sessionId: string): UserSession {
  if (!isValidSessionId(sessionId)) {
    return emptySession(createSessionId());
  }
  try {
    const raw = fs.readFileSync(sessionPath(sessionId), "utf-8");
    return JSON.parse(raw) as UserSession;
  } catch {
    return emptySession(sessionId);
  }
}

export function saveSession(session: UserSession): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  session.updatedAt = new Date().toISOString();
  fs.writeFileSync(sessionPath(session.sessionId), JSON.stringify(session, null, 2), "utf-8");
}

// Shallow-merges new extracted fields; interests are unioned rather than replaced
// so earlier answers aren't lost if the model re-extracts a subset later.
export function mergePreferences(
  current: TripPreferences,
  updates: Partial<TripPreferences>
): TripPreferences {
  const merged: TripPreferences = { ...current, ...updates };
  if (current.interests || updates.interests) {
    const combined = new Set([...(current.interests ?? []), ...(updates.interests ?? [])]);
    merged.interests = Array.from(combined);
  }
  return merged;
}
