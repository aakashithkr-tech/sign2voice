import { ShieldCheck, ShieldAlert, ExternalLink } from 'lucide-react'
import { Badge } from '../ui/Badge'
import { getExplorerTxUrl } from '../../lib/blockchain/explorer.ts'
import type { VerificationStatusResponse } from '../../services/api'

type VerificationLookupResultProps = {
  result: VerificationStatusResponse
}

function formatTimestamp(unixSeconds: number): string {
  if (!unixSeconds) return '\u2014'
  return new Date(unixSeconds * 1000).toLocaleString()
}

/**
 * Renders a live on-chain lookup result. `verified` here always comes
 * straight from the smart contract's verifyRecord() call (Phase 9) — if
 * a record was somehow altered or never actually made it on-chain, this
 * shows the tamper/not-found state rather than assuming success.
 */
export function VerificationLookupResult({ result }: VerificationLookupResultProps) {
  return (
    <div
      className={`rounded-xl border p-6 ${
        result.verified
          ? 'border-signal-teal/40 bg-signal-teal-dim'
          : 'border-danger/30 bg-danger/5'
      }`}
    >
      <div className="flex items-center gap-2">
        {result.verified ? (
          <ShieldCheck className="h-5 w-5 text-signal-teal" strokeWidth={2} />
        ) : (
          <ShieldAlert className="h-5 w-5 text-danger" strokeWidth={2} />
        )}
        {result.verified ? (
          <Badge tone="teal">Verified on-chain</Badge>
        ) : (
          <Badge tone="danger">Not verified</Badge>
        )}
      </div>

      <dl className="mt-4 space-y-1.5 text-sm text-ink">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="shrink-0 text-ink-soft">Session ID</dt>
          <dd className="truncate font-mono" title={result.sessionId}>
            {result.sessionId}
          </dd>
        </div>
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
          <dt className="shrink-0 text-ink-soft">Transaction hash</dt>
          <dd className="truncate font-mono" title={result.transactionHash}>
            {result.transactionHash}
          </dd>
        </div>
        <div className="flex items-baseline justify-between gap-4">
          <dt className="shrink-0 text-ink-soft">On-chain timestamp</dt>
          <dd className="truncate font-mono">{formatTimestamp(result.onChainTimestamp)}</dd>
        </div>
      </dl>

      {result.transactionHash && (
        <a
          href={getExplorerTxUrl(result.network, result.transactionHash)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-signal-teal hover:underline"
        >
          View on Etherscan
          <ExternalLink className="h-3.5 w-3.5" strokeWidth={2} />
        </a>
      )}

      <p className="mt-4 text-xs text-ink-soft">
        This reflects a live read from the blockchain, not a cached status — the record's
        integrity is checked every time you verify.
      </p>
    </div>
  )
}
