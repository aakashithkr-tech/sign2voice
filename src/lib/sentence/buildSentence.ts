import { sentenceRules, buildFallback } from './templates'

/**
 * Converts a recognized sign sequence into a natural sentence.
 *
 * This is a deterministic, template-driven engine — see templates.ts for
 * the rule table. Deterministic rules are preferred over an LLM because
 * they're free, instant, offline, and fully predictable for a demo. If no
 * rule matches, we fall back to presenting the literal signs rather than
 * guessing at meaning.
 *
 * Recognition itself always comes from the CV pipeline (Phase 5) — this
 * function only ever rearranges/phrases signs it's given, never decides
 * which sign was made.
 */
export function buildSentence(signs: string[]): string {
  if (signs.length === 0) return ''

  const normalized = signs.map((s) => s.trim().toUpperCase())

  for (const rule of sentenceRules) {
    if (rule.matches(normalized)) {
      return rule.build(normalized)
    }
  }

  return buildFallback(normalized)
}
