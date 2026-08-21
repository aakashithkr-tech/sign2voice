import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { PageHeader } from '../components/layout/PageHeader'
import { EmptyState } from '../components/ui/EmptyState'
import { LoadingState } from '../components/ui/LoadingState'
import { ErrorState } from '../components/ui/ErrorState'
import { Button } from '../components/ui/Button'
import { VerificationLookupResult } from '../components/verify/VerificationLookupResult'
import { getVerification, ApiError, type VerificationStatusResponse } from '../services/api'

type LookupState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; result: VerificationStatusResponse }
  | { status: 'error'; message: string }

export function Verify() {
  const [searchParams] = useSearchParams()
  const prefillSessionId = searchParams.get('sessionId') ?? ''

  const [sessionId, setSessionId] = useState(prefillSessionId)
  const [lookup, setLookup] = useState<LookupState>({ status: 'idle' })

  const runLookup = async (id: string) => {
    const trimmed = id.trim()
    if (!trimmed) return

    setLookup({ status: 'loading' })
    try {
      const result = await getVerification(trimmed)
      setLookup({ status: 'success', result })
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "We couldn't reach the verification service right now."
      setLookup({ status: 'error', message })
    }
  }

  // Arriving from /history with ?sessionId=... auto-runs the lookup so
  // clicking "Verify" there feels like one action, not two.
  useEffect(() => {
    if (prefillSessionId) void runLookup(prefillSessionId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefillSessionId])

  return (
    <div>
      <PageHeader
        eyebrow="Verify"
        title="Tamper-evident session records"
        description="Look up a session's cryptographic hash to confirm it was recorded on-chain and hasn't been altered. No conversation content is ever stored on-chain."
      />
      <div className="mx-auto max-w-6xl px-6 pb-20">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void runLookup(sessionId)
          }}
          className="mb-8 flex flex-wrap gap-3"
        >
          <label htmlFor="verify-session-id" className="sr-only">
            Session ID
          </label>
          <input
            id="verify-session-id"
            type="text"
            value={sessionId}
            onChange={(e) => setSessionId(e.target.value)}
            placeholder="Paste a session ID"
            className="min-w-0 flex-1 rounded-full border border-line bg-white px-4 py-2.5 text-sm text-ink placeholder:text-ink-soft focus:outline-none"
          />
          <Button type="submit" disabled={!sessionId.trim() || lookup.status === 'loading'}>
            <Search className="h-4 w-4" strokeWidth={2} />
            Verify
          </Button>
        </form>

        {lookup.status === 'idle' && (
          <EmptyState
            title="No record looked up yet"
            message="Paste a session ID above, or follow a Verify link from your history, to check it against the blockchain testnet."
          />
        )}

        {lookup.status === 'loading' && <LoadingState label="Checking the blockchain" />}

        {lookup.status === 'error' && (
          <ErrorState title="Couldn't verify that session" message={lookup.message} />
        )}

        {lookup.status === 'success' && <VerificationLookupResult result={lookup.result} />}
      </div>
    </div>
  )
}
