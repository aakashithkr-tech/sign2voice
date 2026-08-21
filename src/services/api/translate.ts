import { apiFetch } from './client'
import type { TranslateResponse } from './types'

/**
 * Calls the backend's deterministic sentence engine (Phase 7) for a sign
 * sequence. The /translate page itself builds sentences locally via
 * buildSentence.ts for instant, offline feedback as signs are detected —
 * this function isn't on that hot path. It exists so the same canonical
 * sentence logic is reachable over HTTP for anything else that needs it
 * (e.g. a future non-browser client).
 */
export function translateSigns(signs: string[]): Promise<TranslateResponse> {
  return apiFetch<TranslateResponse>('/translate', {
    method: 'POST',
    body: JSON.stringify({ signs }),
  })
}
