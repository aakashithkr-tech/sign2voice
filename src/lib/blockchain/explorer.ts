/**
 * Maps the `network` label the backend returns (see
 * backend/src/utils/env.ts -> BLOCKCHAIN_NETWORK) to a block explorer's
 * transaction URL, so the UI can link straight to the on-chain proof.
 * Defaults to Sepolia Etherscan, since that's the testnet this project
 * is deployed against — unrecognized/empty labels still get a usable
 * link instead of none at all.
 */
const EXPLORER_BASE_BY_NETWORK: Record<string, string> = {
  sepolia: 'https://sepolia.etherscan.io/tx/',
  mainnet: 'https://etherscan.io/tx/',
  homestead: 'https://etherscan.io/tx/',
  goerli: 'https://goerli.etherscan.io/tx/',
  polygon: 'https://polygonscan.com/tx/',
  'polygon-amoy': 'https://amoy.polygonscan.com/tx/',
}

export function getExplorerTxUrl(network: string | undefined, transactionHash: string): string {
  const base = EXPLORER_BASE_BY_NETWORK[(network ?? '').toLowerCase()] ?? EXPLORER_BASE_BY_NETWORK.sepolia
  return `${base}${transactionHash}`
}