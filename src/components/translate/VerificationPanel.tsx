import { ShieldCheck } from 'lucide-react'
import { LoadingState } from '../ui/LoadingState'
import { ErrorState } from '../ui/ErrorState'
import type { VerificationResponse } from '../../services/api'

type VerificationPanelProps = {
  state: 'idle' | 'creating' | 'success' | 'error'
  result: VerificationResponse | null
  errorMessage: string | null
}

/**
 * Shows the real outcome of "Create Verification" — a genuine on-chain
 * hash and transaction from Phase 9's backend, never a fabricated one.
 * Renders nothing in the idle state so it doesn't clutter the page
 * before the user has asked to verify anything.
 */
export function VerificationPanel({ state, result, errorMessage }: VerificationPanelProps) {
  if (state === 'idle') return null

  if (state === 'creating') {
    return (
      <LoadingState
        label="Recording this session on-chain"
        className="rounded-xl border border-line bg-white"
      />
    )
  }

  if (state === 'error') {
    return (
      <ErrorState
        title="Verification not created"
        message={
          errorMessage ??
          "We couldn't create the verification record right now. Your translation is still available."
        }
      />
    )
  }

  if (!result) return null

  return (
    <div className="rounded-xl border border-signal-teal/40 bg-signal-teal-dim p-6">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-signal-teal" strokeWidth={2} />
        <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">Verified on-chain</p>
      </div>
      <dl className="mt-3 space-y-1.5 text-sm text-ink">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="shrink-0 text-ink-soft">Network</dt>
          <dd className="truncate font-mono">{result.network}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="shrink-0 text-ink-soft">Record hash</dt>
          <dd className="truncate font-mono" title={result.recordHash}>
            {result.recordHash}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="shrink-0 text-ink-soft">Transaction</dt>
          <dd className="truncate font-mono" title={result.transactionHash}>
            {result.transactionHash}
          </dd>
        </div>
      </dl>
      <p className="mt-3 text-xs text-ink-soft">
        Only this hash and a timestamp were recorded on-chain — no sign content, transcript, or
        personal data.
      </p>
    </div>
  )
}
