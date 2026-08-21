import { useCallback, useEffect, useRef, useState } from 'react'

type CameraState = 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable'

type UseCameraResult = {
  videoRef: React.RefObject<HTMLVideoElement | null>
  state: CameraState
  start: () => Promise<void>
  stop: () => void
}

/**
 * Manages the real browser camera stream shown in CameraPreview. This is
 * genuine getUserMedia video — separate from sign recognition, which is
 * still mocked until Phase 5.
 */
export function useCamera(): UseCameraResult {
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [state, setState] = useState<CameraState>('idle')

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
    setState('idle')
  }, [])

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setState('unavailable')
      return
    }

    setState('requesting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      setState('active')
    } catch {
      setState('denied')
    }
  }, [])

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  return { videoRef, state, start, stop }
}
