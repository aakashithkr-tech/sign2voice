import { expect } from 'chai'
import { ethers } from 'hardhat'
import { keccak256, toUtf8Bytes } from 'ethers'

describe('RecordRegistry', () => {
  async function deployRegistry() {
    const RecordRegistry = await ethers.getContractFactory('RecordRegistry')
    const registry = await RecordRegistry.deploy()
    await registry.waitForDeployment()
    return registry
  }

  it('registers a hash and reports it as verified', async () => {
    const registry = await deployRegistry()
    const hash = keccak256(toUtf8Bytes('sample-record'))

    await registry.recordHash(hash)
    const [verified, timestamp] = await registry.verifyRecord(hash)

    expect(verified).to.equal(true)
    expect(timestamp).to.be.greaterThan(0n)
  })

  it('reports an unrecorded hash as not verified', async () => {
    const registry = await deployRegistry()
    const hash = keccak256(toUtf8Bytes('never-recorded'))

    const [verified, timestamp] = await registry.verifyRecord(hash)

    expect(verified).to.equal(false)
    expect(timestamp).to.equal(0n)
  })

  it('rejects recording the same hash twice', async () => {
    const registry = await deployRegistry()
    const hash = keccak256(toUtf8Bytes('duplicate'))

    await registry.recordHash(hash)

    await expect(registry.recordHash(hash)).to.be.reverted
  })

  it('emits RecordRegistered with the sender and timestamp', async () => {
    const registry = await deployRegistry()
    const [signer] = await ethers.getSigners()
    const hash = keccak256(toUtf8Bytes('event-check'))

    await expect(registry.recordHash(hash))
      .to.emit(registry, 'RecordRegistered')
      .withArgs(hash, (ts: bigint) => ts > 0n, signer.address)
  })
})
