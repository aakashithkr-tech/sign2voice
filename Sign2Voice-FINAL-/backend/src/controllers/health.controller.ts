import type { Request, Response } from 'express'
import type { HealthResponseBody } from '../types/index.js'

export function getHealth(_req: Request, res: Response<HealthResponseBody>): void {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() })
}
