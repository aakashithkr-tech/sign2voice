/**
 * Deterministic rules for turning a sign sequence into a natural sentence.
 *
 * Rules are checked top-to-bottom; the first whose `matches` returns true
 * wins. Keep this list ordered from most-specific (exact multi-sign
 * combinations) to least-specific (single-sign fallbacks) — that's what
 * lets "PLEASE HELP" produce something better than "HELP" alone would.
 *
 * This only covers the ~12-word prototype vocabulary in
 * src/data/vocabulary.ts. Extend both together as the vocabulary grows.
 */

export type SentenceRule = {
  /** Human-readable label, useful for debugging/tests. */
  name: string
  matches: (signs: string[]) => boolean
  build: (signs: string[]) => string
}

const has = (signs: string[], sign: string) => signs.includes(sign)
const includesAll = (signs: string[], required: string[]) => required.every((s) => has(signs, s))

export const sentenceRules: SentenceRule[] = [
  {
    name: 'please + help',
    matches: (s) => includesAll(s, ['PLEASE', 'HELP']),
    build: () => 'Please help me.',
  },
  {
    name: 'thank you + good',
    matches: (s) => includesAll(s, ['THANK YOU', 'GOOD']),
    build: () => 'Thank you, that is good.',
  },
  {
    name: 'I/ME + need + water',
    matches: (s) => includesAll(s, ['I / ME', 'NEED', 'WATER']),
    build: () => 'I need water.',
  },
  {
    name: 'I/ME + need + food',
    matches: (s) => includesAll(s, ['I / ME', 'NEED', 'FOOD']),
    build: () => 'I need food.',
  },
  {
    name: 'I/ME + need + help',
    matches: (s) => includesAll(s, ['I / ME', 'NEED', 'HELP']),
    build: () => 'I need help.',
  },
  {
    name: 'I/ME + help',
    matches: (s) => includesAll(s, ['I / ME', 'HELP']),
    build: () => 'I need help.',
  },
  {
    name: 'I/ME + water',
    matches: (s) => includesAll(s, ['I / ME', 'WATER']),
    build: () => 'I would like water.',
  },
  {
    name: 'I/ME + food',
    matches: (s) => includesAll(s, ['I / ME', 'FOOD']),
    build: () => 'I would like food.',
  },
  {
    name: 'need alone',
    matches: (s) => s.length === 1 && s[0] === 'NEED',
    build: () => 'I need something.',
  },
  {
    name: 'I/ME + good',
    matches: (s) => includesAll(s, ['I / ME', 'GOOD']),
    build: () => 'I am good.',
  },
  {
    name: 'I/ME + name',
    matches: (s) => includesAll(s, ['I / ME', 'NAME']),
    build: () => "I'd like to share my name.",
  },
  {
    name: 'hello leading a longer sequence',
    matches: (s) => s[0] === 'HELLO' && s.length > 1,
    build: (s) => `Hello. ${buildFallback(s.slice(1))}`,
  },
  { name: 'hello alone', matches: (s) => s.length === 1 && s[0] === 'HELLO', build: () => 'Hello.' },
  {
    name: 'thank you alone',
    matches: (s) => s.length === 1 && s[0] === 'THANK YOU',
    build: () => 'Thank you.',
  },
  { name: 'please alone', matches: (s) => s.length === 1 && s[0] === 'PLEASE', build: () => 'Please.' },
  { name: 'yes alone', matches: (s) => s.length === 1 && s[0] === 'YES', build: () => 'Yes.' },
  { name: 'no alone', matches: (s) => s.length === 1 && s[0] === 'NO', build: () => 'No.' },
  { name: 'stop alone', matches: (s) => s.length === 1 && s[0] === 'STOP', build: () => 'Stop.' },
  { name: 'good alone', matches: (s) => s.length === 1 && s[0] === 'GOOD', build: () => 'Good.' },
  { name: 'help alone', matches: (s) => s.length === 1 && s[0] === 'HELP', build: () => 'I need help.' },
  {
    name: 'water alone',
    matches: (s) => s.length === 1 && s[0] === 'WATER',
    build: () => 'I would like water.',
  },
  {
    name: 'food alone',
    matches: (s) => s.length === 1 && s[0] === 'FOOD',
    build: () => 'I would like food.',
  },
  { name: 'name alone', matches: (s) => s.length === 1 && s[0] === 'NAME', build: () => 'My name.' },
  { name: 'I/ME alone', matches: (s) => s.length === 1 && s[0] === 'I / ME', build: () => 'Me.' },
]

/**
 * Last-resort formatting for sequences no rule recognizes: just present
 * the literal signs as a sentence, without inventing meaning that isn't
 * there. Exported so rules (like the "hello leading" one above) can
 * compose with it for the remainder of a sequence.
 */
export function buildFallback(signs: string[]): string {
  if (signs.length === 0) return ''
  const phrase = signs.join(' ').toLowerCase()
  return phrase.charAt(0).toUpperCase() + phrase.slice(1) + '.'
}
