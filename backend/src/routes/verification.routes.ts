import { Router } from 'express'
import { postCreateVerification, getVerificationStatus } from '../controllers/verification.controller.js'
import { validateBody } from '../middleware/validateBody.js'
import { verificationBodySchema } from '../services/verification.schema.js'
import { asyncHandler } from '../utils/asyncHandler.js'

export const verificationRouter = Router()

verificationRouter.post(
  '/verification/create',
  validateBody(verificationBodySchema),
  asyncHandler(postCreateVerification),
)

verificationRouter.get('/verification/:sessionId', asyncHandler(getVerificationStatus))
