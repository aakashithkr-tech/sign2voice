/**
 * Placeholder sentence builder for UI development only.
 *
 * Joins the recognized sign sequence into a lowercase phrase. Phase 6
 * replaces this with the real deterministic template engine (and optional
 * LLM correction step). Kept in its own module so that swap is a one-line
 * change in Translate.tsx.
 */
export function buildSentence(signs: string[]): string {
  if (signs.length === 0) return ''
  const phrase = signs.join(' ').toLowerCase()
  return phrase.charAt(0).toUpperCase() + phrase.slice(1) + '.'
}
