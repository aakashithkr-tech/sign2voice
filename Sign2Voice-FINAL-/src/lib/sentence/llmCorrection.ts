/**
 * Optional extension point for natural-language *correction* of a
 * sentence that the deterministic template engine (buildSentence.ts)
 * already produced.
 *
 * NOT wired into the app yet — there's no backend to call until Phase 7,
 * and this file is intentionally a no-op stub until then. When it is
 * wired up, remember the hard rule from the project spec:
 *
 *   The LLM may only smooth phrasing of a sentence it's given. It must
 *   NEVER be given raw signs and asked to guess what was signed — sign
 *   recognition comes exclusively from the CV pipeline (Phase 5).
 *
 * Call site (future): const final = await correctSentence(buildSentence(signs))
 */
export async function correctSentence(sentence: string): Promise<string> {
  // No-op until a backend correction endpoint exists (Phase 7+).
  return sentence
}
