import type { RecognizerStatus } from '../../lib/recognizer/types'

type RecognitionStatusProps = {
  status: RecognizerStatus
}

const statusConfig: Record<RecognizerStatus, { label: string; dot: string }> = {
  idle: { label: 'Idle', dot: 'bg-ink-soft/40' },
  initializing: { label: 'Starting recognition\u2026', dot: 'bg-signal-amber' },
  active: { label: 'Recognizing (mock)', dot: 'bg-signal-teal' },
  error: { label: 'Recognition error', dot: 'bg-danger' },
}

export function RecognitionStatus({ status }: RecognitionStatusProps) {
  const config = statusConfig[status]
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 font-mono text-xs text-ink-soft">
      <span
        className={`h-2 w-2 rounded-full ${config.dot} ${
          status === 'active' || status === 'initializing' ? 'animate-pulse' : ''
        }`}
      />
      {config.label}
    </div>
  )
}
