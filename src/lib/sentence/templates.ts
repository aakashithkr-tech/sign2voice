/**
 * Turns any sequence of recognized signs into a natural sentence, using
 * each sign's grammatical ROLE (see src/data/vocabulary.ts) rather than
 * a hardcoded list of exact word combinations.
 *
 * Why: the old version only produced a real sentence for combinations
 * someone had specifically coded (e.g. "PLEASE + HELP"). Any other
 * combination fell back to literally joining the raw sign words, which
 * doesn't read as a sentence. This composer instead classifies every
 * sign into a role — pronoun, verb, object, greeting, etc. — and
 * assembles a sentence from whichever roles are present. That means a
 * newly trained sign automatically participates correctly as long as
 * `role` is set for it in vocabulary.ts; no new rule has to be written
 * for every new combination.
 *
 * This is still fully deterministic (no LLM, no network, no
 * fabrication) — it only ever rearranges/phrases signs it's given.
 */

import { supportedVocabulary, type SignRole } from '../../data/vocabulary'

const ROLE_BY_SIGN: Record<string, SignRole> = Object.fromEntries(
  supportedVocabulary.map((entry) => [entry.sign, entry.role]),
)

const GREETING_TEXT: Record<string, string> = {
  HELLO: 'Hello.',
  'GOOD MORNING': 'Good morning.',
  'GOOD AFTERNOON': 'Good afternoon.',
  'GOOD EVENING': 'Good evening.',
  'GOOD NIGHT': 'Good night.',
}

const OBJECT_TEXT: Record<string, string> = {
  WATER: 'water',
  FOOD: 'food',
}

/** Joins ["water", "food"] into "water and food"; a single item passes through. */
function joinNaturally(items: string[]): string {
  if (items.length === 0) return ''
  if (items.length === 1) return items[0]
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/**
 * Last-resort formatting for signs whose role we don't recognize (e.g. a
 * newly trained sign someone forgot to tag with a role): just present the
 * literal signs as a sentence, without inventing meaning that isn't there.
 */
export function buildFallback(signs: string[]): string {
  if (signs.length === 0) return ''
  const phrase = signs.join(' ').toLowerCase()
  return capitalize(phrase) + '.'
}

/**
 * Builds a natural-language sentence from a sequence of recognized sign
 * labels (already uppercased/trimmed by the caller). See file header for
 * the general approach.
 */
export function composeSentence(signs: string[]): string {
  if (signs.length === 0) return ''

  // Preserve first-seen order per role, but dedupe repeats of the exact
  // same sign (holding a sign a beat too long shouldn't repeat a clause).
  const seen = new Set<string>()
  const ordered = signs.filter((sign) => {
    if (seen.has(sign)) return false
    seen.add(sign)
    return true
  })

  const byRole = new Map<SignRole, string[]>()
  const unknown: string[] = []
  for (const sign of ordered) {
    const role = ROLE_BY_SIGN[sign]
    if (!role) {
      unknown.push(sign)
      continue
    }
    const bucket = byRole.get(role) ?? []
    bucket.push(sign)
    byRole.set(role, bucket)
  }

  const sentences: string[] = []
  const consumedRoles = new Set<SignRole>()

  // 1. Greetings always lead, one sentence per greeting sign present.
  for (const sign of byRole.get('greeting') ?? []) {
    sentences.push(GREETING_TEXT[sign] ?? capitalize(sign.toLowerCase()) + '.')
  }
  consumedRoles.add('greeting')

  const hasPronoun = (byRole.get('pronoun')?.length ?? 0) > 0
  const objects = (byRole.get('object') ?? []).map((sign) => OBJECT_TEXT[sign] ?? sign.toLowerCase())
  const hasNeed = (byRole.get('need')?.length ?? 0) > 0
  const hasHelp = (byRole.get('help')?.length ?? 0) > 0
  const hasRequest = (byRole.get('request')?.length ?? 0) > 0
  const hasGratitude = (byRole.get('gratitude')?.length ?? 0) > 0
  const hasDescriptor = (byRole.get('descriptor')?.length ?? 0) > 0
  const hasNoun = (byRole.get('noun')?.length ?? 0) > 0

  const subject = hasPronoun ? 'I' : null
  let helpHandled = false

  // 2. "please" + a help-style verb -> a polite request.
  if (hasRequest && hasHelp) {
    sentences.push('Please help me.')
    consumedRoles.add('request')
    consumedRoles.add('help')
    helpHandled = true
  }

  // 3. Needing something. With named objects: "I need water and food."
  //    Without: "I need something."
  if (hasNeed) {
    if (objects.length > 0) {
      sentences.push(`${subject ?? 'I'} need ${joinNaturally(objects)}.`)
      consumedRoles.add('object')
    } else if (!hasHelp) {
      // If HELP is also present, its own clause below already covers
      // "need" — saying both would read as two separate requests.
      sentences.push(`${subject ?? 'I'} need something.`)
    }
    consumedRoles.add('need')
  }

  // 4. A bare "help" (not already folded into the polite request above).
  if (hasHelp && !helpHandled) {
    sentences.push(`${subject ?? 'I'} need help.`)
    consumedRoles.add('help')
  }

  // 5. Leftover named objects with no explicit "need" -> a want/like phrasing.
  const leftoverObjects = objects.length > 0 && !consumedRoles.has('object')
  if (leftoverObjects) {
    sentences.push(`${subject ?? 'I'} would like ${joinNaturally(objects)}.`)
    consumedRoles.add('object')
  }

  // 6. Gratitude, optionally paired with a descriptor ("thank you, that is good").
  if (hasGratitude && hasDescriptor) {
    sentences.push('Thank you, that is good.')
    consumedRoles.add('gratitude')
    consumedRoles.add('descriptor')
  } else if (hasGratitude) {
    sentences.push('Thank you.')
    consumedRoles.add('gratitude')
  }

  // 7. A descriptor left over (no gratitude to pair with).
  if (hasDescriptor && !consumedRoles.has('descriptor')) {
    sentences.push(subject ? `${subject} am good.` : 'That is good.')
    consumedRoles.add('descriptor')
  }

  // 8. Introducing a name.
  if (hasNoun) {
    sentences.push(subject ? "I'd like to share my name." : 'My name.')
    consumedRoles.add('noun')
  }

  // 9. A request that never got paired with a verb above.
  if (hasRequest && !consumedRoles.has('request')) {
    sentences.push('Please.')
    consumedRoles.add('request')
  }

  // 10. Simple standalone roles: affirmation, negation, command.
  for (const sign of byRole.get('affirmation') ?? []) {
    sentences.push(capitalize(sign.toLowerCase()) + '.')
  }
  for (const sign of byRole.get('negation') ?? []) {
    sentences.push(capitalize(sign.toLowerCase()) + '.')
  }
  for (const sign of byRole.get('command') ?? []) {
    sentences.push(capitalize(sign.toLowerCase()) + '.')
  }

  // 11. A lone pronoun with nothing else attached to it.
  if (hasPronoun && sentences.length === 0) {
    sentences.push('Me.')
  }

  // 12. Anything with no recognized role (e.g. a sign added without a
  // `role` tag yet) is appended literally rather than silently dropped.
  if (unknown.length > 0) {
    sentences.push(buildFallback(unknown))
  }

  if (sentences.length === 0) {
    return buildFallback(ordered)
  }

  return sentences.join(' ')
}