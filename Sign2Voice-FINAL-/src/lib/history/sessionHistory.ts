export type VerificationStatus = 'pending' | 'verified' | 'failed'

export type SessionHistoryEntry = {
  sessionId: string
  createdAt: string
  recognizedPhrase: string[]
  sentence: string
  verificationStatus: VerificationStatus
  recordHash?: string
  transactionHash?: string
  network?: string
}

const STORAGE_KEY = 'sign2voice:sessions'
const MAX_ENTRIES = 100

function hasLocalStorage(): boolean {
  return typeof window !== 'undefined' && 'localStorage' in window
}

function readAll(): SessionHistoryEntry[] {
  if (!hasLocalStorage()) return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as SessionHistoryEntry[]) : []
  } catch {
    return []
  }
}

function writeAll(entries: SessionHistoryEntry[]): void {
  if (!hasLocalStorage()) return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_ENTRIES)))
  } catch {
    // Storage can fail (quota, private browsing) — history is a convenience
    // feature, not the source of truth, so we fail silently rather than
    // interrupt the translation/verification flow.
  }
}

/** Most recent first. */
export function listSessions(): SessionHistoryEntry[] {
  return readAll().sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function getSession(sessionId: string): SessionHistoryEntry | undefined {
  return readAll().find((entry) => entry.sessionId === sessionId)
}

export function saveSession(entry: SessionHistoryEntry): void {
  const entries = readAll().filter((e) => e.sessionId !== entry.sessionId)
  writeAll([entry, ...entries])
}

export function updateSessionStatus(
  sessionId: string,
  patch: Partial<Omit<SessionHistoryEntry, 'sessionId' | 'createdAt'>>,
): void {
  const entries = readAll()
  const index = entries.findIndex((e) => e.sessionId === sessionId)
  if (index === -1) return
  entries[index] = { ...entries[index], ...patch }
  writeAll(entries)
}
