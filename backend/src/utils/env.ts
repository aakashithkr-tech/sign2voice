import 'dotenv/config'

/**
 * Centralized, validated access to environment configuration. Nothing
 * else in the codebase should read `process.env` directly — that keeps
 * every required variable documented in one place (see .env.example)
 * and fails fast with a clear message if something's missing.
 */
function requireEnv(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`)
  }
  return value
}

export const env = {
  port: Number(requireEnv('PORT', '4000')),
  corsOrigin: requireEnv('CORS_ORIGIN', 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim()),
  nodeEnv: requireEnv('NODE_ENV', 'development'),
  isProduction: (process.env.NODE_ENV ?? 'development') === 'production',
}
