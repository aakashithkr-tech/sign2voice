import { Router } from 'express'
import { postTranslate } from '../controllers/translate.controller.js'
import { validateBody } from '../middleware/validateBody.js'
import { translateBodySchema } from '../services/translate.schema.js'

export const translateRouter = Router()

translateRouter.post('/translate', validateBody(translateBodySchema), postTranslate)
