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

export type VerificationRequestBody = {
  sessionId: string
  intent: string
}

export type VerificationResponseBody = {
  sessionId: string
  intent: string
  status: string
  verificationId?: string
  transactionHash?: string
  network?: string
  [key: string]: unknown
}

export type VerificationStatusResponseBody = {
  sessionId: string
  status: string
  verified?: boolean
  timestamp?: number
  transactionHash?: string
  network?: string
  [key: string]: unknown
}

export class AppError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 400) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
  }
}
