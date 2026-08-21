import { z } from 'zod'

/**
 * Structural validation for a verification request. `intent` is a short,
 * non-sensitive label describing why the record exists (e.g. what kind of
 * assistance was requested) — never free text from a conversation.
 */
export const verificationBodySchema = z.object({
  sessionId: z
    .string()
    .trim()
    .min(1, 'sessionId is required')
    .max(128, 'sessionId is too long'),
  intent: z
    .string()
    .trim()
    .min(1, 'intent is required')
    .max(64, 'intent is too long'),
})
