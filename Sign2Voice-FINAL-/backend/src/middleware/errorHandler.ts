import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../types/index.js'
import { env } from '../utils/env.js'

/** Catches routes that don't match anything and turns them into a clean 404. */
export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ error: `No route for ${req.method} ${req.path}` })
}

/**
 * Central error handler — must be registered last, after all routes.
 * Known, expected errors (AppError) return their intended status code
 * and message. Anything else is an unexpected failure: log it server-side,
 * but never leak internals (stack traces, raw error messages) to the client.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message })
    return
  }

  console.error('Unexpected error:', err)
  res.status(500).json({
    error: 'Something went wrong on our end. Please try again.',
    ...(env.isProduction ? {} : { detail: err instanceof Error ? err.message : String(err) }),
  })
}
