/**
 * User-scoped browser persistence for chat (Phase F-7 isolation fix).
 *
 * Before F-4 continuous chat, `session_id` was global. F-4 added
 * `serenemind_chat_transcript` — also global — so User B inherited User A's UI state.
 * Backend JWT scoping was already correct; the leak was client-side only.
 */

export const ACTIVE_USER_STORAGE_KEY = "serenemind_active_user_id";

/** Legacy keys from pre-F-7 builds — must never be reused across accounts. */
const LEGACY_SESSION_KEY = "session_id";
const LEGACY_TRANSCRIPT_KEY = "serenemind_chat_transcript";

export function sessionStorageKey(userId: string): string {
  return `serenemind_session_id_${userId}`;
}

export function transcriptStorageKey(userId: string): string {
  return `serenemind_chat_transcript_${userId}`;
}

export function clearLegacyGlobalChatStorage(): void {
  try {
    localStorage.removeItem(LEGACY_SESSION_KEY);
    localStorage.removeItem(LEGACY_TRANSCRIPT_KEY);
  } catch {
    /* private mode */
  }
}

function migrateLegacyToScoped(userId: string): void {
  try {
    const legacySession = localStorage.getItem(LEGACY_SESSION_KEY);
    const legacyTranscript = localStorage.getItem(LEGACY_TRANSCRIPT_KEY);
    if (legacySession) {
      localStorage.setItem(sessionStorageKey(userId), legacySession);
    }
    if (legacyTranscript) {
      localStorage.setItem(transcriptStorageKey(userId), legacyTranscript);
    }
  } catch {
    /* ignore */
  }
}

/** Call after a successful login so account switches never reuse another user's globals. */
export function onUserAuthenticated(userId: string): void {
  if (!userId) return;
  const previous = getActiveUserId();
  if (previous && previous !== userId) {
    clearLegacyGlobalChatStorage();
  } else if (!readScopedSessionId(userId) && !readScopedTranscript(userId)) {
    migrateLegacyToScoped(userId);
    clearLegacyGlobalChatStorage();
  } else {
    clearLegacyGlobalChatStorage();
  }
  try {
    localStorage.setItem(ACTIVE_USER_STORAGE_KEY, userId);
  } catch {
    /* ignore */
  }
}

export function getActiveUserId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_USER_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearUserScopedClientState(userId: string): void {
  try {
    localStorage.removeItem(sessionStorageKey(userId));
    localStorage.removeItem(transcriptStorageKey(userId));
  } catch {
    /* ignore */
  }
}

/** Full client chat cache wipe on logout. */
export function clearAllUserClientStateOnLogout(): void {
  const active = getActiveUserId();
  if (active) {
    clearUserScopedClientState(active);
  }
  clearLegacyGlobalChatStorage();
  try {
    localStorage.removeItem(ACTIVE_USER_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function readScopedSessionId(userId: string): string | null {
  try {
    return localStorage.getItem(sessionStorageKey(userId));
  } catch {
    return null;
  }
}

export function writeScopedSessionId(userId: string, sessionId: string): void {
  try {
    localStorage.setItem(sessionStorageKey(userId), sessionId);
  } catch {
    /* ignore */
  }
}

export function removeScopedSessionId(userId: string): void {
  try {
    localStorage.removeItem(sessionStorageKey(userId));
  } catch {
    /* ignore */
  }
}

export function readScopedTranscript<T>(userId: string): T | null {
  try {
    const raw = localStorage.getItem(transcriptStorageKey(userId));
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeScopedTranscript(userId: string, value: unknown): void {
  try {
    localStorage.setItem(transcriptStorageKey(userId), JSON.stringify(value));
  } catch {
    /* ignore */
  }
}
