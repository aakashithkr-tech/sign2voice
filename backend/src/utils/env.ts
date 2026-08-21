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
  // Intentionally NOT validated with requireEnv: the server should still
  // start and serve /api/translate even if blockchain verification hasn't
  // been configured yet. blockchain.service.ts checks these at call time
  // and returns a clean 503 if they're missing.
  blockchain: {
    rpcUrl: process.env.BLOCKCHAIN_RPC_URL,
    privateKey: process.env.BLOCKCHAIN_PRIVATE_KEY,
    contractAddress: process.env.CONTRACT_ADDRESS,
    network: process.env.BLOCKCHAIN_NETWORK ?? 'sepolia',
  },
}
