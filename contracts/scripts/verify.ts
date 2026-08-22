import { ethers } from 'hardhat'

/**
 * Reads a hash's on-chain status directly from a deployed RecordRegistry,
 * independent of the backend — useful for confirming a deployment works
 * end-to-end. Run with:
 *   CONTRACT_ADDRESS=0xYourAddress HASH=0xYourHash npm run verify:sepolia
 */
async function main() {
  const contractAddress = process.env.CONTRACT_ADDRESS
  const hash = process.env.HASH

  if (!contractAddress || !hash) {
    throw new Error('Set both CONTRACT_ADDRESS and HASH env vars before running this script.')
  }

  const registry = await ethers.getContractAt('RecordRegistry', contractAddress)
  const [verified, timestamp] = await registry.verifyRecord(hash)

  console.log('Hash:     ', hash)
  console.log('Verified: ', verified)
  console.log('Timestamp:', verified ? new Date(Number(timestamp) * 1000).toISOString() : 'n/a')
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
