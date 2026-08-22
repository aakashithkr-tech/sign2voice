import { ShieldCheck, ArrowRight, ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { LoadingState } from '../ui/LoadingState'
import { ErrorState } from '../ui/ErrorState'
import { getExplorerTxUrl } from '../../lib/blockchain/explorer.ts'
import type { VerificationResponse } from '../../services/api'

type VerificationPanelProps = {
  state: 'idle' | 'creating' | 'success' | 'error'
  result: VerificationResponse | null
  errorMessage: string | null
  /** Needed to build the "View Blockchain Proof" link to /verify. */
  sessionId: string | null
}

/**
 * Shows the real outcome of "Create Verification" — a genuine on-chain
 * hash and transaction from Phase 9's backend, never a fabricated one.
 * Renders nothing in the idle state so it doesn't clutter the page
 * before the user has asked to verify anything.
 */
export function VerificationPanel({ state, result, errorMessage, sessionId }: VerificationPanelProps) {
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

      <div className="mt-3 flex flex-wrap items-center gap-4">
        <a
          href={getExplorerTxUrl(result.network, result.transactionHash)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-signal-teal hover:underline"
        >
          View on Etherscan
          <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
        </a>
        {sessionId && (
          <Link
            to={`/verify?sessionId=${encodeURIComponent(sessionId)}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-signal-teal hover:underline"
          >
            View Blockchain Proof
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
          </Link>
        )}
      </div>

      <p className="mt-3 text-xs text-ink-soft">
        Only this hash and a timestamp were recorded on-chain — no sign content, transcript, or
        personal data.
      </p>
    </div>
  )
}
