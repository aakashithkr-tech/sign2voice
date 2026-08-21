# Sign2Voice — Smart Contract (Phase 8)

Minimal Solidity contract that stores only a **hash + timestamp** of a
non-sensitive Sign2Voice session record, for later tamper-evident
verification. No raw camera footage, biometrics, or personal data ever
touches the chain.

## Contract

`contracts/RecordRegistry.sol`

- `recordHash(bytes32 hash)` — registers a new hash on-chain, emits `RecordRegistered`.
- `verifyRecord(bytes32 hash)` — returns `(verified, timestamp)` for a given hash.

## Setup

```bash
cd contracts
npm install
cp .env.example .env
# fill in SEPOLIA_RPC_URL and DEPLOYER_PRIVATE_KEY (testnet-only wallet)
```

## Compile

```bash
npm run compile
```

## Test locally (Hardhat in-memory network, no testnet needed)

```bash
npx hardhat test
```

## Deploy to Sepolia testnet

```bash
npm run deploy:sepolia
```

This prints the deployed contract address and network. Save the address —
it's needed for `CONTRACT_ADDRESS` in the backend in Phase 9.

## Verify a hash after deployment

```bash
CONTRACT_ADDRESS=0xYourAddress HASH=0xYourHash npm run verify:sepolia
```

## Why Sepolia

Sepolia is a free, public Ethereum testnet with widely available faucets,
which makes it a reasonable default for a hackathon demo. Any EVM-compatible
testnet works the same way — just add a network entry in `hardhat.config.ts`.

## What's intentionally NOT here yet

- No backend integration (`POST /api/verification/create`) — that's Phase 9.
- No frontend calls to the contract — that's Phase 10.
- No mainnet deployment — a hackathon MVP has no business writing to mainnet.
