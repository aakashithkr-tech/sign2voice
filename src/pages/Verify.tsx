import { PageHeader } from '../components/layout/PageHeader'
import { EmptyState } from '../components/ui/EmptyState'

export function Verify() {
  return (
    <div>
      <PageHeader
        eyebrow="Verify"
        title="Tamper-evident session records"
        description="Look up a session's cryptographic hash to confirm it was recorded on-chain and hasn't been altered. No conversation content is ever stored on-chain."
      />
      <div className="mx-auto max-w-6xl px-6 pb-20">
        <EmptyState
          title="No record looked up yet"
          message="Verification will confirm a session's hash against the blockchain testnet once that layer is connected."
        />
      </div>
    </div>
  )
}
