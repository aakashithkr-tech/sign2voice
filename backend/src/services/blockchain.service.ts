import { Contract, JsonRpcProvider, Wallet } from 'ethers'
import { AppError } from '../types/index.js'
import { env } from '../utils/env.js'

/**
 * Human-readable ABI matching contracts/contracts/RecordRegistry.sol
 * exactly. Kept inline (rather than importing a compiled artifact) so the
 * backend has no build-time dependency on the separate Hardhat workspace.
 * If the contract's interface ever changes, update both this ABI and the
 * Solidity source together.
 */
const RECORD_REGISTRY_ABI = [
  'function recordHash(bytes32 hash) external',
  'function verifyRecord(bytes32 hash) external view returns (bool verified, uint256 timestamp)',
  'event RecordRegistered(bytes32 indexed hash, uint256 timestamp, address indexed sender)',
] as const

let contractSingleton: Contract | null = null

/**
 * Lazily builds a signer-connected Contract instance. Lazy on purpose: a
 * missing blockchain configuration should not prevent the rest of the API
 * (e.g. /api/translate) from starting up — it should only fail the
 * verification endpoints that actually need it.
 */
function getContract(): Contract {
  if (contractSingleton) return contractSingleton

  const { rpcUrl, privateKey, contractAddress } = env.blockchain
  if (!rpcUrl || !privateKey || !contractAddress) {
    throw new AppError(
      'Blockchain verification is not configured on this server.',
      503,
    )
  }

  const provider = new JsonRpcProvider(rpcUrl)
  const wallet = new Wallet(privateKey, provider)
  contractSingleton = new Contract(contractAddress, RECORD_REGISTRY_ABI, wallet)
  return contractSingleton
}

export type RegisterHashResult = {
  transactionHash: string
  network: string
}

/**
 * Submits a hash to the smart contract and waits for it to be mined.
 * Throws AppError on any RPC/contract failure so the caller can surface a
 * clean, non-technical message instead of a raw ethers error.
 */
export async function registerHash(hash: string): Promise<RegisterHashResult> {
  const contract = getContract()

  try {
    const tx = await contract.recordHash(hash)
    const receipt = await tx.wait()
    const network = await contract.runner?.provider?.getNetwork()

    return {
      transactionHash: receipt.hash,
      network: network?.name ?? env.blockchain.network,
    }
  } catch (error) {
    console.error('Blockchain recordHash failed:', error)
    throw new AppError(
      'Could not create the verification record on-chain right now. Please try again shortly.',
      502,
    )
  }
}

export type CheckHashResult = {
  verified: boolean
  timestamp: number
}

/** Reads live chain state for a hash — always reflects the real contract, never a cache. */
export async function checkHash(hash: string): Promise<CheckHashResult> {
  const contract = getContract()

  try {
    const [verified, timestamp]: [boolean, bigint] = await contract.verifyRecord(hash)
    return { verified, timestamp: Number(timestamp) }
  } catch (error) {
    console.error('Blockchain verifyRecord failed:', error)
    throw new AppError(
      'Could not reach the blockchain to verify this record right now.',
      502,
    )
  }
}
