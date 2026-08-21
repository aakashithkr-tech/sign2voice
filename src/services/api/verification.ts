import { apiFetch } from './client'
import type { VerificationResponse, VerificationStatusResponse } from './types'

/**
 * Creates a tamper-evident verification record for a session: the
 * backend hashes a canonical, non-sensitive record and writes it to the
 * RecordRegistry smart contract (Phase 8/9). Returns the real
 * transaction hash — never a fabricated one.
 */
export function createVerification(sessionId: string, intent: string): Promise<VerificationResponse> {
  return apiFetch<VerificationResponse>('/verification/create', {
    method: 'POST',
    body: JSON.stringify({ sessionId, intent }),
  })
}

/** Looks up a session's verification record and re-checks it against live chain state. */
export function getVerification(sessionId: string): Promise<VerificationStatusResponse> {
  return apiFetch<VerificationStatusResponse>(`/verification/${encodeURIComponent(sessionId)}`)
}
