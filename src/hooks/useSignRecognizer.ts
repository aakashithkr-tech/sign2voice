import { useCallback, useEffect, useRef, useState } from 'react'
import type { RecognizedSign, RecognizerStatus, SignRecognizer } from '../lib/recognizer/types'

type UseSignRecognizerResult = {
  status: RecognizerStatus
  current: RecognizedSign | null
  sequence: RecognizedSign[]
  error: string | null
  /**
   * True while a hand is visibly held in front of the camera but doesn't
   * match any trained sign confidently enough (Phase 12). Cleared as soon
   * as a real detection lands or the recognizer stops, so it never lingers
   * as a stale warning.
   */
  unsupportedGesture: boolean
  start: () => void
  stop: () => void
  clear: () => void
}

/**
 * Bridges a SignRecognizer implementation (mock today, real CV in Phase 5)
 * to React state. Components never talk to the recognizer directly.
 */
export function useSignRecognizer(
  recognizer: SignRecognizer,
  onLandmarks?: (landmarks: { x: number; y: number; z: number }[] | null) => void,
): UseSignRecognizerResult {
  const [status, setStatus] = useState<RecognizerStatus>('idle')
  const [current, setCurrent] = useState<RecognizedSign | null>(null)
  const [sequence, setSequence] = useState<RecognizedSign[]>([])
  const [error, setError] = useState<string | null>(null)
  const [unsupportedGesture, setUnsupportedGesture] = useState(false)
  const lastAppendedSign = useRef<string | null>(null)

  const start = useCallback(() => {
    setError(null)
    setUnsupportedGesture(false)
    recognizer.start({
      onDetect: (result) => {
        setCurrent(result)
        setUnsupportedGesture(false)
        // Naive de-duplication so the same sign held in view doesn't spam
        // the sequence. Phase 5's real debounce/temporal-smoothing logic
        // replaces this.
        if (result.sign !== lastAppendedSign.current) {
          setSequence((prev) => [...prev, result])
          lastAppendedSign.current = result.sign
        }
      },
      onStatusChange: setStatus,
      onError: (message) => {
        setStatus('error')
        setError(message)
      },
      onUnsupported: () => {
        setUnsupportedGesture(true)
      },
      onLandmarks,
    })
  }, [recognizer, onLandmarks])

  const stop = useCallback(() => {
    recognizer.stop()
    setStatus('idle')
    setCurrent(null)
    setUnsupportedGesture(false)
    onLandmarks?.(null)
  }, [recognizer, onLandmarks])

  const clear = useCallback(() => {
    setSequence([])
    lastAppendedSign.current = null
    setUnsupportedGesture(false)
  }, [])

  useEffect(() => {
    return () => recognizer.stop()
  }, [recognizer])

  return { status, current, sequence, error, unsupportedGesture, start, stop, clear }
}