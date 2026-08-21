import type { Request, Response } from 'express'
import { generateSentence } from '../services/sentence.service.js'
import type { TranslateRequestBody, TranslateResponseBody } from '../types/index.js'

export function postTranslate(
  req: Request<unknown, TranslateResponseBody, TranslateRequestBody>,
  res: Response<TranslateResponseBody>,
): void {
  const { signs } = req.body
  const sentence = generateSentence(signs)
  res.status(200).json({ signs, sentence })
}
