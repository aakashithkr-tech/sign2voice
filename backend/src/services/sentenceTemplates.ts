/**
 * Turns any sequence of recognized signs into a natural sentence, using
 * each sign's grammatical ROLE rather than a hardcoded list of exact
 * word combinations.
 *
 * This is a direct port of the frontend's src/lib/sentence/templates.ts
 * (kept in sync intentionally so /api/translate and the client-side
 * preview never disagree on phrasing). The frontend and backend are
 * separate npm projects for this hackathon, so this is duplicated rather
 * than shared via a package — if this grows, pulling both into a small
 * shared workspace package would be the next step.
 *
 * Why role-based instead of a combination lookup table: the old version
 * only produced a real sentence for combinations someone had specifically
 * coded (e.g. "PLEASE + HELP"). Any other combination fell back to
 * literally joining the raw sign words. This composer classifies every
 * sign into a role — pronoun, verb, object, greeting, etc. — and
 * assembles a sentence from whichever roles are present, so a newly
 * trained sign participates correctly as soon as it's added to
 * ROLE_BY_SIGN below, without a new rule per combination.
 */

export type SignRole =
  | 'greeting'
  | 'affirmation'
  | 'negation'
  | 'gratitude'
  | 'request'
  | 'pronoun'
  | 'need'
  | 'help'
  | 'object'
  | 'descriptor'
  | 'noun'
  | 'command'

/** Kept in sync with supportedVocabulary in the frontend's src/data/vocabulary.ts. */
const ROLE_BY_SIGN: Record<string, SignRole> = {
  HELLO: 'greeting',
  YES: 'affirmation',
  NO: 'negation',
  'THANK YOU': 'gratitude',
  PLEASE: 'request',
  HELP: 'help',
  WATER: 'object',
  STOP: 'command',
  NEED: 'need',
  FOOD: 'object',
  GOOD: 'descriptor',
  NAME: 'noun',
  'I / ME': 'pronoun',
  'GOOD MORNING': 'greeting',
  'GOOD AFTERNOON': 'greeting',
  'GOOD EVENING': 'greeting',
  'GOOD NIGHT': 'greeting',
}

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
 * Last-resort formatting for signs whose role we don't recognize: just
 * present the literal signs as a sentence, without inventing meaning
 * that isn't there.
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

  if (hasRequest && hasHelp) {
    sentences.push('Please help me.')
    consumedRoles.add('request')
    consumedRoles.add('help')
    helpHandled = true
  }

  if (hasNeed) {
    if (objects.length > 0) {
      sentences.push(`${subject ?? 'I'} need ${joinNaturally(objects)}.`)
      consumedRoles.add('object')
    } else if (!hasHelp) {
      sentences.push(`${subject ?? 'I'} need something.`)
    }
    consumedRoles.add('need')
  }

  if (hasHelp && !helpHandled) {
    sentences.push(`${subject ?? 'I'} need help.`)
    consumedRoles.add('help')
  }

  const leftoverObjects = objects.length > 0 && !consumedRoles.has('object')
  if (leftoverObjects) {
    sentences.push(`${subject ?? 'I'} would like ${joinNaturally(objects)}.`)
    consumedRoles.add('object')
  }

  if (hasGratitude && hasDescriptor) {
    sentences.push('Thank you, that is good.')
    consumedRoles.add('gratitude')
    consumedRoles.add('descriptor')
  } else if (hasGratitude) {
    sentences.push('Thank you.')
    consumedRoles.add('gratitude')
  }

  if (hasDescriptor && !consumedRoles.has('descriptor')) {
    sentences.push(subject ? `${subject} am good.` : 'That is good.')
    consumedRoles.add('descriptor')
  }

  if (hasNoun) {
    sentences.push(subject ? "I'd like to share my name." : 'My name.')
    consumedRoles.add('noun')
  }

  if (hasRequest && !consumedRoles.has('request')) {
    sentences.push('Please.')
    consumedRoles.add('request')
  }

  for (const sign of byRole.get('affirmation') ?? []) {
    sentences.push(capitalize(sign.toLowerCase()) + '.')
  }
  for (const sign of byRole.get('negation') ?? []) {
    sentences.push(capitalize(sign.toLowerCase()) + '.')
  }
  for (const sign of byRole.get('command') ?? []) {
    sentences.push(capitalize(sign.toLowerCase()) + '.')
  }

  if (hasPronoun && sentences.length === 0) {
    sentences.push('Me.')
  }

  if (unknown.length > 0) {
    sentences.push(buildFallback(unknown))
  }

  if (sentences.length === 0) {
    return buildFallback(ordered)
  }

  return sentences.join(' ')
}