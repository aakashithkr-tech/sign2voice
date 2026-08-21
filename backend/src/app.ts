import express from 'express'
import cors from 'cors'
import { env } from './utils/env.js'
import { healthRouter } from './routes/health.routes.js'
import { translateRouter } from './routes/translate.routes.js'
import { verificationRouter } from './routes/verification.routes.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'

export function createApp() {
  const app = express()

  app.use(
    cors({
      origin: env.corsOrigin,
    }),
  )
  app.use(express.json({ limit: '100kb' }))

  app.use('/api', healthRouter)
  app.use('/api', translateRouter)
  app.use('/api', verificationRouter)

  app.use(notFoundHandler)
  app.use(errorHandler)

  return app
}
