import { z } from 'zod'

/**
 * Structural validation only — this does not check signs against the
 * supported vocabulary list, since that list lives on the frontend and
 * will keep growing. The recognized-sign strings are trusted to have
 * come from the CV pipeline; this just guards against malformed requests.
 */
export const translateBodySchema = z.object({
  signs: z
    .array(z.string().trim().min(1, 'sign labels cannot be empty'))
    .min(1, 'at least one sign is required')
    .max(30, 'too many signs in a single request'),
})
