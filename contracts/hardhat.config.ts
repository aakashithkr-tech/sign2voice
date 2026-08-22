import type { HardhatUserConfig } from 'hardhat/config'
import '@nomicfoundation/hardhat-toolbox'
import * as dotenv from 'dotenv'

dotenv.config()

const SEPOLIA_RPC_URL = process.env.SEPOLIA_RPC_URL ?? ''
const DEPLOYER_PRIVATE_KEY = process.env.DEPLOYER_PRIVATE_KEY ?? ''

const config: HardhatUserConfig = {
  solidity: '0.8.24',
  networks: {
    // Local in-memory chain for `npx hardhat test` — no keys/RPC needed.
    hardhat: {},
    sepolia: {
      url: SEPOLIA_RPC_URL,
      // Only wire up the deployer account if a key is actually present,
      // so `hardhat compile`/`hardhat test` never fail just because
      // .env hasn't been filled in yet.
      accounts: DEPLOYER_PRIVATE_KEY ? [DEPLOYER_PRIVATE_KEY] : [],
    },
  },
}

export default config
