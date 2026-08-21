import type { RecognizedSign } from '../../lib/recognizer/types'
import { EmptyState } from '../ui/EmptyState'

type SignSequenceProps = {
  sequence: RecognizedSign[]
}

export function SignSequence({ sequence }: SignSequenceProps) {
  if (sequence.length === 0) {
    return (
      <EmptyState
        title="No signs yet"
        message="Recognized signs will appear here in order as you sign."
        className="py-10"
      />
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      {sequence.map((entry, i) => (
        <span
          key={`${entry.sign}-${entry.timestamp}-${i}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-signal-teal/40 bg-signal-teal-dim px-3 py-1.5 font-mono text-xs text-ink"
        >
          <span className="text-ink-soft">{i + 1}</span>
          {entry.sign}
        </span>
      ))}
    </div>
  )
}
