import { Camera, CameraOff, VideoOff } from 'lucide-react'
import { Button } from '../ui/Button'
import type { RefObject } from 'react'

type CameraPreviewState = 'idle' | 'requesting' | 'active' | 'denied' | 'unavailable'

type CameraPreviewProps = {
  videoRef: RefObject<HTMLVideoElement | null>
  /** Optional: transparent canvas drawn on top of the video for the live hand-landmark overlay (dots + skeleton). */
  overlayCanvasRef?: RefObject<HTMLCanvasElement | null>
  state: CameraPreviewState
  onStart: () => void
  onStop: () => void
}

export function CameraPreview({ videoRef, overlayCanvasRef, state, onStart, onStop }: CameraPreviewProps) {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-line bg-ink">
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`h-full w-full object-cover ${state === 'active' ? 'block' : 'hidden'}`}
      />
      {overlayCanvasRef && (
        <canvas
          ref={overlayCanvasRef}
          className={`pointer-events-none absolute inset-0 h-full w-full ${state === 'active' ? 'block' : 'hidden'}`}
        />
      )}

      {state !== 'active' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-6 text-center">
          {state === 'idle' && (
            <>
              <Camera className="h-8 w-8 text-paper/70" strokeWidth={1.75} />
              <p className="max-w-xs text-sm text-paper/80">
                Turn on your camera to start signing. Nothing is recorded or sent anywhere.
              </p>
              <Button variant="primary" onClick={onStart}>
                Start camera
              </Button>
            </>
          )}

          {state === 'requesting' && (
            <p className="font-mono text-sm text-paper/80">Requesting camera access&hellip;</p>
          )}

          {state === 'denied' && (
            <>
              <CameraOff className="h-8 w-8 text-signal-amber" strokeWidth={1.75} />
              <p className="max-w-xs text-sm text-paper/80">
                Camera access was denied. Allow camera permission in your browser settings, then
                try again.
              </p>
              <Button variant="secondary" onClick={onStart}>
                Try again
              </Button>
            </>
          )}

          {state === 'unavailable' && (
            <>
              <VideoOff className="h-8 w-8 text-signal-amber" strokeWidth={1.75} />
              <p className="max-w-xs text-sm text-paper/80">
                No camera was found on this device. Connect a camera and reload the page.
              </p>
            </>
          )}
        </div>
      )}

      {state === 'active' && (
        <div className="absolute bottom-3 right-3">
          <Button variant="secondary" onClick={onStop} className="bg-white/90">
            Stop camera
          </Button>
        </div>
      )}
    </div>
  )
}
