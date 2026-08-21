import { keccak256, toUtf8Bytes } from 'ethers'
import { AppError } from '../types/index.js'
import * as blockchainService from './blockchain.service.js'
import type { VerificationResponseBody, VerificationStatusResponseBody } from '../types/index.js'

type StoredVerification = {
  sessionId: string
  recordHash: string
  transactionHash: string
  network: string
  createdAt: string
}

/**
 * In-memory session -> verification store. This is a deliberate hackathon
 * MVP simplification: the blockchain is the tamper-evident source of
 * truth for the hash itself, but something has to map a human-friendly
 * sessionId to that hash for the /history and /verify UI. A restart loses
 * this mapping (though the on-chain record itself is untouched). Swapping
 * this for a real database is a drop-in replacement — see README "Future
 * scope".
 */
const verifications = new Map<string, StoredVerification>()

/**
 * Builds the canonical, non-sensitive record that gets hashed. Only
 * identifiers and a coarse intent label go in here — never raw signs,
 * transcripts, or anything from the camera/translation pipeline.
 */
function buildCanonicalRecord(sessionId: string, intent: string, createdAt: string) {
  return JSON.stringify({ sessionId, intent, createdAt })
}

export async function createVerification(
  sessionId: string,
  intent: string,
): Promise<VerificationResponseBody> {
  if (verifications.has(sessionId)) {
    throw new AppError('A verification record already exists for this session.', 409)
  }

  const createdAt = new Date().toISOString()
  const canonicalRecord = buildCanonicalRecord(sessionId, intent, createdAt)
  const recordHash = keccak256(toUtf8Bytes(canonicalRecord))

  const { transactionHash, network } = await blockchainService.registerHash(recordHash)

  verifications.set(sessionId, { sessionId, recordHash, transactionHash, network, createdAt })

  return { sessionId, recordHash, transactionHash, network, verified: true }
}

export async function getVerification(
  sessionId: string,
): Promise<VerificationStatusResponseBody> {
  const stored = verifications.get(sessionId)
  if (!stored) {
    throw new AppError('No verification record found for this session.', 404)
  }

  // Always re-check against live chain data rather than trusting the
  // local store's "verified: true" from creation time — this is what
  // makes tamper detection real rather than assumed.
  const { verified, timestamp } = await blockchainService.checkHash(stored.recordHash)

  return {
    sessionId: stored.sessionId,
    recordHash: stored.recordHash,
    transactionHash: stored.transactionHash,
    network: stored.network,
    verified,
    onChainTimestamp: timestamp,
  }
}
