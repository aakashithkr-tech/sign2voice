export type VocabularyEntry = {
  sign: string
  gloss: string
  /**
   * Phase 2: the 8-sign "get this rock-solid first" core set. Training
   * studio surfaces these first and targets them for the full 30–50
   * sample quota before the rest of the vocabulary is worth touching.
   */
  priority?: boolean
}

/** Where to find real, verified ISL reference material — never fabricated in-app. */
export const ISL_REFERENCE_URL = 'https://islrtc.nic.in/isl-dictionary/'
export const ISL_REFERENCE_LABEL = 'ISLRTC — Indian Sign Language Dictionary'

/**
 * Prototype vocabulary — the small set of ISL signs this MVP is built to
 * recognize. Intentionally limited: it exists to prove the full pipeline
 * (camera -> landmarks -> recognition -> sentence -> speech -> verification)
 * works end-to-end, not to cover ISL. Phase 5 replaces the recognition
 * behind these labels; extend this list as the trained set grows.
 */
export const supportedVocabulary: VocabularyEntry[] = [
  { sign: 'HELLO', gloss: 'Greeting', priority: true },
  { sign: 'YES', gloss: 'Affirmation', priority: true },
  { sign: 'NO', gloss: 'Negation', priority: true },
  { sign: 'THANK YOU', gloss: 'Gratitude', priority: true },
  { sign: 'PLEASE', gloss: 'Request', priority: true },
  { sign: 'HELP', gloss: 'Request assistance', priority: true },
  { sign: 'WATER', gloss: 'Object', priority: true },
  { sign: 'STOP', gloss: 'Command', priority: true },
  { sign: 'NEED', gloss: 'Requirement' },
  { sign: 'FOOD', gloss: 'Object' },
  { sign: 'GOOD', gloss: 'Descriptor' },
  { sign: 'NAME', gloss: 'Introduction' },
  { sign: 'I / ME', gloss: 'Pronoun' },
  { sign: 'GOOD MORNING', gloss: 'Greeting' },
  { sign: 'GOOD AFTERNOON', gloss: 'Greeting' },
  { sign: 'GOOD EVENING', gloss: 'Greeting' },
  { sign: 'GOOD NIGHT', gloss: 'Greeting' },
]

export const prioritySigns = supportedVocabulary.filter((v) => v.priority)