import type { NextFunction, Request, Response } from 'express'
import type { ZodSchema } from 'zod'
import { AppError } from '../types/index.js'

/**
 * Validates req.body against a zod schema before the route's controller
 * ever runs. On success, req.body is replaced with the parsed (and
 * type-coerced/trimmed) value. On failure, forwards a 400 AppError with
 * a readable message instead of letting bad input reach business logic.
 */
export function validateBody(schema: ZodSchema) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body)
    if (!result.success) {
      const message = result.error.issues
        .map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`)
        .join('; ')
      next(new AppError(`Invalid request: ${message}`, 400))
      return
    }
    req.body = result.data
    next()
  }
}
