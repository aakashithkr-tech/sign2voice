import type { RecognizedSign, RecognizerStatus } from '../../lib/recognizer/types'
import { ConfidenceIndicator } from './ConfidenceIndicator'

type DetectedSignProps = {
  status: RecognizerStatus
  current: RecognizedSign | null
}

export function DetectedSign({ status, current }: DetectedSignProps) {
  if (status !== 'active' && status !== 'initializing') {
    return (
      <div className="rounded-xl border border-dashed border-line bg-paper-dim/60 px-6 py-8 text-center">
        <p className="text-sm text-ink-soft">Start the camera to begin recognizing signs.</p>
      </div>
    )
  }

  if (!current) {
    return (
      <div className="rounded-xl border border-line bg-white px-6 py-8 text-center">
        <p className="text-sm text-ink-soft">Show a supported sign to the camera.</p>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-line bg-white px-6 py-8 text-center">
      <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">Detected sign</p>
      <p className="mt-2 font-display text-4xl font-semibold text-ink">{current.sign}</p>
      <div className="mt-4 flex justify-center">
        <ConfidenceIndicator confidence={current.confidence} />
      </div>
    </div>
  )
}
