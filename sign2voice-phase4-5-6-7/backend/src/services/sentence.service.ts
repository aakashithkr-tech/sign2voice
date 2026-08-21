import { sentenceRules, buildFallback } from './sentenceTemplates.js'

/**
 * Converts a validated sign sequence into a natural sentence. Pure
 * business logic, deliberately kept out of the route/controller layer so
 * it's independently testable and reusable (e.g. from a future
 * verification service that needs the sentence too).
 */
export function generateSentence(signs: string[]): string {
  if (signs.length === 0) return ''

  const normalized = signs.map((s) => s.trim().toUpperCase())

  for (const rule of sentenceRules) {
    if (rule.matches(normalized)) {
      return rule.build(normalized)
    }
  }

  return buildFallback(normalized)
}
