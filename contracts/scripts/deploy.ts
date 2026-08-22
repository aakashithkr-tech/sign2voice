import { ethers } from 'hardhat'

/**
 * Deploys RecordRegistry and prints everything needed to wire it into
 * the backend. Run with:
 *   npm run deploy:sepolia
 */
async function main() {
  const RecordRegistry = await ethers.getContractFactory('RecordRegistry')
  const registry = await RecordRegistry.deploy()
  await registry.waitForDeployment()

  const address = await registry.getAddress()
  const network = await ethers.provider.getNetwork()
  const deployTx = registry.deploymentTransaction()

  console.log('RecordRegistry deployed')
  console.log('  Address:      ', address)
  console.log('  Network:      ', network.name, `(chainId ${network.chainId})`)
  console.log('  Deploy tx:    ', deployTx?.hash ?? 'n/a')
  console.log('\nAdd these to backend/.env:')
  console.log(`BLOCKCHAIN_CONTRACT_ADDRESS=${address}`)
  console.log(`BLOCKCHAIN_NETWORK=${network.name}`)
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
