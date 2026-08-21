import { useCallback, useEffect, useRef, useState } from 'react'

type SpeechState = 'idle' | 'speaking' | 'unsupported' | 'error'

type UseTextToSpeechResult = {
  state: SpeechState
  speak: (text: string) => void
  stop: () => void
  replay: () => void
}

/**
 * Thin wrapper around the browser's built-in SpeechSynthesis API. No
 * external speech service is used — everything happens on-device.
 *
 * Wired into TranslationControls' Speak/Stop buttons in Phase 4. "Replay"
 * re-speaks the last successfully spoken text without needing it passed
 * in again.
 */
export function useTextToSpeech(): UseTextToSpeechResult {
  const [state, setState] = useState<SpeechState>(
    typeof window !== 'undefined' && 'speechSynthesis' in window ? 'idle' : 'unsupported',
  )
  const lastTextRef = useRef<string>('')

  const speak = useCallback((text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setState('unsupported')
      return
    }

    const trimmed = text.trim()
    if (!trimmed) return

    try {
      window.speechSynthesis.cancel()

      const utterance = new SpeechSynthesisUtterance(trimmed)
      utterance.onstart = () => setState('speaking')
      utterance.onend = () => setState('idle')
      utterance.onerror = () => setState('error')

      lastTextRef.current = trimmed
      window.speechSynthesis.speak(utterance)
    } catch {
      setState('error')
    }
  }, [])

  const stop = useCallback(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    setState('idle')
  }, [])

  const replay = useCallback(() => {
    if (lastTextRef.current) speak(lastTextRef.current)
  }, [speak])

  // Stop any speech in flight if the component using this hook unmounts.
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
    }
  }, [])

  return { state, speak, stop, replay }
}
