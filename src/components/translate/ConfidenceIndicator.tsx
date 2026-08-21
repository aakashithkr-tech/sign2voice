type ConfidenceIndicatorProps = {
  confidence: number
}

export function ConfidenceIndicator({ confidence }: ConfidenceIndicatorProps) {
  const pct = Math.round(confidence * 100)
  const tone =
    confidence >= 0.8 ? 'bg-signal-teal' : confidence >= 0.6 ? 'bg-signal-amber' : 'bg-ink-soft/50'

  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 w-32 overflow-hidden rounded-full bg-paper-dim">
        <div
          className={`h-full rounded-full transition-all duration-300 ${tone}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="font-mono text-xs text-ink-soft">{pct}%</span>
    </div>
  )
}
