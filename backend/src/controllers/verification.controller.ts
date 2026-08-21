import type { Request, Response } from 'express'
import * as verificationService from '../services/verification.service.js'
import type {
  VerificationRequestBody,
  VerificationResponseBody,
  VerificationStatusResponseBody,
} from '../types/index.js'

export async function postCreateVerification(
  req: Request<unknown, VerificationResponseBody, VerificationRequestBody>,
  res: Response<VerificationResponseBody>,
): Promise<void> {
  const { sessionId, intent } = req.body
  const result = await verificationService.createVerification(sessionId, intent)
  res.status(201).json(result)
}

export async function getVerificationStatus(
  req: Request<{ sessionId: string }>,
  res: Response<VerificationStatusResponseBody>,
): Promise<void> {
  const { sessionId } = req.params
  const result = await verificationService.getVerification(sessionId)
  res.status(200).json(result)
}
