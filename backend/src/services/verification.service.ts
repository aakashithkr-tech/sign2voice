import { keccak256, toUtf8Bytes } from 'ethers'
import { readFile, writeFile, mkdir } from 'fs/promises'
import { existsSync } from 'fs'
import { fileURLToPath } from 'url'
import path from 'path'
import { AppError } from '../types/index.js'
import * as blockchainService from './blockchain.service.js'
import type { VerificationResponseBody, VerificationStatusResponseBody } from '../types/index.js'

type StoredVerification = {
  sessionId: string
  intent: string
  recordHash: string
  transactionHash: string
  network: string
  createdAt: string
}

// Persisted to disk as JSON so records survive a server restart —
// previously this was an in-memory Map only, which lost every record
// the moment the process restarted (or on Vercel, the moment a
// serverless instance recycled). Same in-memory Map is still kept as a
// fast cache in front of the file; the file is the source of truth.
//
// Note: on Vercel's serverless functions, only /tmp is writable, and
// /tmp is not guaranteed to persist across every invocation or region —
// so this makes local/dev usage fully reliable and improves same-instance
// reliability on Vercel, but a real database (e.g. Vercel KV/Postgres) is
// still the correct long-term fix for guaranteed cross-request
// persistence in serverless production.
const DATA_DIR = process.env.VERCEL
  ? '/tmp/sign2voice-data'
  : path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'data')
const DATA_FILE = path.join(DATA_DIR, 'verifications.json')

const verifications = new Map<string, StoredVerification>()
let loaded = false

async function ensureLoaded(): Promise<void> {
  if (loaded) return
  loaded = true
  try {
    if (existsSync(DATA_FILE)) {
      const raw = await readFile(DATA_FILE, 'utf-8')
      const parsed = JSON.parse(raw) as StoredVerification[]
      for (const entry of parsed) verifications.set(entry.sessionId, entry)
    }
  } catch {
    // Corrupt or unreadable file — start fresh rather than crash the
    // server. Verification creation still works; only old records are lost.
  }
}

async function persist(): Promise<void> {
  try {
    if (!existsSync(DATA_DIR)) await mkdir(DATA_DIR, { recursive: true })
    await writeFile(DATA_FILE, JSON.stringify([...verifications.values()], null, 2), 'utf-8')
  } catch {
    // Disk write can fail (read-only fs, permissions). The in-memory Map
    // still has the record for this process's lifetime, so we don't
    // throw — verification creation should not fail just because the
    // durability write failed.
  }
}

function buildCanonicalRecord(sessionId: string, intent: string, createdAt: string) {
  return JSON.stringify({ sessionId, intent, createdAt })
}

export async function createVerification(
  sessionId: string,
  intent: string,
): Promise<VerificationResponseBody> {
  await ensureLoaded()

  if (verifications.has(sessionId)) {
    throw new AppError('A verification record already exists for this session.', 409)
  }

  const createdAt = new Date().toISOString()
  const canonicalRecord = buildCanonicalRecord(sessionId, intent, createdAt)
  const recordHash = keccak256(toUtf8Bytes(canonicalRecord))

  const { transactionHash, network } = await blockchainService.registerHash(recordHash)

  verifications.set(sessionId, {
    sessionId,
    intent,
    recordHash,
    transactionHash,
    network,
    createdAt,
  })
  await persist()

  return {
    sessionId,
    intent,
    recordHash,
    transactionHash,
    network,
    status: 'verified',
    verified: true,
  }
}

export async function getVerification(
  sessionId: string,
): Promise<VerificationStatusResponseBody> {
  await ensureLoaded()

  const stored = verifications.get(sessionId)

  if (!stored) {
    throw new AppError('No verification record found for this session.', 404)
  }

  const { verified, timestamp } = await blockchainService.checkHash(stored.recordHash)

  return {
    sessionId: stored.sessionId,
    intent: stored.intent,
    recordHash: stored.recordHash,
    transactionHash: stored.transactionHash,
    network: stored.network,
    status: verified ? 'verified' : 'tampered',
    verified,
    onChainTimestamp: timestamp,
  }
}