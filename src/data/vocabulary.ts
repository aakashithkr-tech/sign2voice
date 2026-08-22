export type VocabularyEntry = {
  sign: string
  gloss: string
}

/**
 * Prototype vocabulary — the small set of ISL signs this MVP is built to
 * recognize. Intentionally limited: it exists to prove the full pipeline
 * (camera -> landmarks -> recognition -> sentence -> speech -> verification)
 * works end-to-end, not to cover ISL. Phase 5 replaces the recognition
 * behind these labels; extend this list as the trained set grows.
 */
export const supportedVocabulary: VocabularyEntry[] = [
  { sign: 'HELLO', gloss: 'Greeting' },
  { sign: 'THANK YOU', gloss: 'Gratitude' },
  { sign: 'PLEASE', gloss: 'Request' },
  { sign: 'YES', gloss: 'Affirmation' },
  { sign: 'NO', gloss: 'Negation' },
  { sign: 'HELP', gloss: 'Request assistance' },
  { sign: 'NEED', gloss: 'Requirement' },
  { sign: 'WATER', gloss: 'Object' },
  { sign: 'FOOD', gloss: 'Object' },
  { sign: 'STOP', gloss: 'Command' },
  { sign: 'GOOD', gloss: 'Descriptor' },
  { sign: 'NAME', gloss: 'Introduction' },
  { sign: 'I / ME', gloss: 'Pronoun' },
  { sign: 'GOOD MORNING', gloss: 'Greeting' },
  { sign: 'GOOD AFTERNOON', gloss: 'Greeting' },
  { sign: 'GOOD EVENING', gloss: 'Greeting' },
  { sign: 'GOOD NIGHT', gloss: 'Greeting' },
]
