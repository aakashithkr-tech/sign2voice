import { composeSentence } from './templates'

/**
 * Converts a recognized sign sequence into a natural sentence.
 *
 * This is a deterministic, role-based composer (see templates.ts) —
 * preferred over an LLM because it's free, instant, offline, and fully
 * predictable. It generalizes to any combination of signs whose roles
 * are known, rather than needing a hardcoded rule per combination.
 *
 * Recognition itself always comes from the CV pipeline (Phase 5) — this
 * function only ever rearranges/phrases signs it's given, never decides
 * which sign was made.
 */
export function buildSentence(signs: string[]): string {
  if (signs.length === 0) return ''
  const normalized = signs.map((s) => s.trim().toUpperCase())
  return composeSentence(normalized)
}