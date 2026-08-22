// Vercel serverless entry point. This does NOT replace src/index.ts —
// that's still used for local dev (`npm run dev`, real app.listen()).
// On Vercel, there's no persistent server process; instead, Vercel calls
// this file's default export (the Express app itself, which is a valid
// (req, res) handler) once per incoming request. All existing routes,
// middleware, and business logic in src/ are unchanged and reused as-is.
import { createApp } from '../src/app.js'

const app = createApp()

export default app