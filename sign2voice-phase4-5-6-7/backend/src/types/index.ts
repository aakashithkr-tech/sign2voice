export type TranslateRequestBody = {
  signs: string[]
}

export type TranslateResponseBody = {
  signs: string[]
  sentence: string
}

export type HealthResponseBody = {
  status: 'ok'
  timestamp: string
}

/**
 * Thrown by services/controllers for expected, user-facing failures
 * (bad input, not found, etc). The error middleware knows how to turn
 * this into a proper HTTP response; anything else is treated as an
 * unexpected 500 and logged.
 */
export class AppError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
  }
}
