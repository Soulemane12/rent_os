import type { ScoredListing } from "./scoring";

const KEYS = {
  liked: "homeswipe_liked",
  passed: "homeswipe_passed",
  sessionId: "homeswipe_session_id",
} as const;

export function getSessionId(): string {
  if (typeof window === "undefined") return "server";
  try {
    let id = window.localStorage.getItem(KEYS.sessionId);
    if (!id) {
      id = `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      window.localStorage.setItem(KEYS.sessionId, id);
    }
    return id;
  } catch {
    return "anon";
  }
}

function read<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // quota exceeded or private-mode browser — silently skip
  }
}

export const storage = {
  loadLiked: (): ScoredListing[] => read<ScoredListing[]>(KEYS.liked) ?? [],
  saveLiked: (l: ScoredListing[]) => write(KEYS.liked, l),
  loadPassed: (): ScoredListing[] => read<ScoredListing[]>(KEYS.passed) ?? [],
  savePassed: (l: ScoredListing[]) => write(KEYS.passed, l),
  clearAll: () => {
    if (typeof window === "undefined") return;
    // Preserve the session_id across "Clear all" — it's an analytics identifier,
    // not user data, and rotating it on every clear would fragment metrics.
    window.localStorage.removeItem(KEYS.liked);
    window.localStorage.removeItem(KEYS.passed);
  },
};
