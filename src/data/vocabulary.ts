/**
 * Grammatical role a sign plays when composing a sentence. This is what
 * lets src/lib/sentence/templates.ts build sentences for ANY combination
 * of signs (not just ones someone thought to hardcode ahead of time) —
 * see that file for the composer that consumes this.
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

export type VocabularyEntry = {
  sign: string
  gloss: string
  /** Grammatical role used by the sentence composer. */
  role: SignRole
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
 *
 * When adding a new sign, always set `role` — it's what lets the sentence
 * composer generalize to combinations nobody explicitly coded a rule for.
 */
export const supportedVocabulary: VocabularyEntry[] = [
  { sign: 'HELLO', gloss: 'Greeting', role: 'greeting', priority: true },
  { sign: 'YES', gloss: 'Affirmation', role: 'affirmation', priority: true },
  { sign: 'NO', gloss: 'Negation', role: 'negation', priority: true },
  { sign: 'THANK YOU', gloss: 'Gratitude', role: 'gratitude', priority: true },
  { sign: 'PLEASE', gloss: 'Request', role: 'request', priority: true },
  { sign: 'HELP', gloss: 'Request assistance', role: 'help', priority: true },
  { sign: 'WATER', gloss: 'Object', role: 'object', priority: true },
  { sign: 'STOP', gloss: 'Command', role: 'command', priority: true },
  { sign: 'NEED', gloss: 'Requirement', role: 'need' },
  { sign: 'FOOD', gloss: 'Object', role: 'object' },
  { sign: 'GOOD', gloss: 'Descriptor', role: 'descriptor' },
  { sign: 'NAME', gloss: 'Introduction', role: 'noun' },
  { sign: 'I / ME', gloss: 'Pronoun', role: 'pronoun' },
  { sign: 'GOOD MORNING', gloss: 'Greeting', role: 'greeting' },
  { sign: 'GOOD AFTERNOON', gloss: 'Greeting', role: 'greeting' },
  { sign: 'GOOD EVENING', gloss: 'Greeting', role: 'greeting' },
  { sign: 'GOOD NIGHT', gloss: 'Greeting', role: 'greeting' },
  // New static signs
  { sign: 'MY', gloss: 'Possessive pronoun', role: 'pronoun' },
  { sign: 'YOU', gloss: 'Pronoun', role: 'pronoun' },
  { sign: 'FRIEND', gloss: 'Noun', role: 'noun' },
  { sign: 'BAD', gloss: 'Descriptor', role: 'descriptor' },
  { sign: 'BEAUTIFUL', gloss: 'Descriptor', role: 'descriptor' },
  { sign: 'REQUEST', gloss: 'Ask for something', role: 'request' },
  { sign: 'SKIN', gloss: 'Noun', role: 'noun' },
]

export const prioritySigns = supportedVocabulary.filter((v) => v.priority)