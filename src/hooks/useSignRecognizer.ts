import { useCallback, useEffect, useRef, useState } from 'react'
import type { RecognizedSign, RecognizerStatus, SignRecognizer } from '../lib/recognizer/types'

type UseSignRecognizerResult = {
  status: RecognizerStatus
  current: RecognizedSign | null
  sequence: RecognizedSign[]
  error: string | null
  start: () => void
  stop: () => void
  clear: () => void
}

/**
 * Bridges a SignRecognizer implementation (mock today, real CV in Phase 5)
 * to React state. Components never talk to the recognizer directly.
 */
export function useSignRecognizer(recognizer: SignRecognizer): UseSignRecognizerResult {
  const [status, setStatus] = useState<RecognizerStatus>('idle')
  const [current, setCurrent] = useState<RecognizedSign | null>(null)
  const [sequence, setSequence] = useState<RecognizedSign[]>([])
  const [error, setError] = useState<string | null>(null)
  const lastAppendedSign = useRef<string | null>(null)

  const start = useCallback(() => {
    setError(null)
    recognizer.start({
      onDetect: (result) => {
        setCurrent(result)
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
    })
  }, [recognizer])

  const stop = useCallback(() => {
    recognizer.stop()
    setStatus('idle')
    setCurrent(null)
  }, [recognizer])

  const clear = useCallback(() => {
    setSequence([])
    lastAppendedSign.current = null
  }, [])

  useEffect(() => {
    return () => recognizer.stop()
  }, [recognizer])

  return { status, current, sequence, error, start, stop, clear }
}
