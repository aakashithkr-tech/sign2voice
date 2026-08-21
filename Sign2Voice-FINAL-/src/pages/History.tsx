import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { PageHeader } from '../components/layout/PageHeader'
import { EmptyState } from '../components/ui/EmptyState'
import { Badge } from '../components/ui/Badge'
import { listSessions, type SessionHistoryEntry } from '../lib/history/sessionHistory'

function statusBadge(status: SessionHistoryEntry['verificationStatus']) {
  if (status === 'verified') return <Badge tone="teal">Verified</Badge>
  if (status === 'pending') return <Badge tone="amber">Pending</Badge>
  return <Badge tone="danger">Failed</Badge>
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleString()
  } catch {
    return iso
  }
}

export function History() {
  // Sessions live in this browser's localStorage, not a backend database —
  // see src/lib/history/sessionHistory.ts for why. Re-read on mount so a
  // session created moments ago on /translate shows up immediately.
  const [sessions, setSessions] = useState<SessionHistoryEntry[]>([])

  useEffect(() => {
    setSessions(listSessions())
  }, [])

  return (
    <div>
      <PageHeader
        eyebrow="History"
        title="Your past sessions"
        description="Every translated session you've created a verification record for appears here with its recognized phrase, generated sentence, and verification status."
      />
      <div className="mx-auto max-w-6xl px-6 pb-20">
        {sessions.length === 0 ? (
          <EmptyState
            title="No sessions yet"
            message="Once you translate a sign sequence and create a verification on /translate, it will show up here."
          />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-line bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-paper-dim/60 text-xs uppercase tracking-wide text-ink-soft">
                  <th className="px-4 py-3 font-mono font-medium">Session</th>
                  <th className="px-4 py-3 font-mono font-medium">Date</th>
                  <th className="px-4 py-3 font-mono font-medium">Recognized phrase</th>
                  <th className="px-4 py-3 font-mono font-medium">Generated sentence</th>
                  <th className="px-4 py-3 font-mono font-medium">Status</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {sessions.map((session) => (
                  <tr key={session.sessionId} className="border-b border-line last:border-0">
                    <td className="max-w-[10rem] truncate px-4 py-3 font-mono text-xs text-ink-soft" title={session.sessionId}>
                      {session.sessionId}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-ink-soft">
                      {formatDate(session.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-ink">
                      {session.recognizedPhrase.length > 0
                        ? session.recognizedPhrase.join(' \u2192 ')
                        : '\u2014'}
                    </td>
                    <td className="max-w-xs px-4 py-3 text-ink">{session.sentence || '\u2014'}</td>
                    <td className="px-4 py-3">{statusBadge(session.verificationStatus)}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        to={`/verify?sessionId=${encodeURIComponent(session.sessionId)}`}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-signal-teal hover:underline"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" strokeWidth={2} />
                        Verify
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
