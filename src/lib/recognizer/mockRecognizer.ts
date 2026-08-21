import { supportedVocabulary } from '../../data/vocabulary'
import type { RecognizerCallbacks, SignRecognizer } from './types'

const DETECTION_INTERVAL_MS = 1800

/**
 * Fake recognizer for UI development only.
 *
 * It does not look at the camera feed at all — it just cycles through the
 * supported vocabulary on a timer with a randomized confidence score. This
 * exists purely so CameraPreview / RecognitionStatus / SignSequence etc.
 * have real data to render while Phase 5 builds the actual MediaPipe +
 * classifier pipeline. It is intentionally the only place in the codebase
 * that "pretends" to recognize a sign, and it is clearly labeled as mock
 * everywhere it's surfaced in the UI.
 */
export class MockSignRecognizer implements SignRecognizer {
  private timer: ReturnType<typeof setInterval> | null = null

  start(callbacks: RecognizerCallbacks): void {
    callbacks.onStatusChange?.('initializing')

    // Simulate a short model "warm-up" before detections start flowing.
    const warmup = setTimeout(() => {
      callbacks.onStatusChange?.('active')
      this.timer = setInterval(() => {
        const entry =
          supportedVocabulary[Math.floor(Math.random() * supportedVocabulary.length)]
        const confidence = Math.round((0.55 + Math.random() * 0.44) * 100) / 100

        callbacks.onDetect({
          sign: entry.sign,
          confidence,
          timestamp: new Date().toISOString(),
        })
      }, DETECTION_INTERVAL_MS)
    }, 700)

    // Allow stop() to cancel warm-up too.
    this.timer = warmup as unknown as ReturnType<typeof setInterval>
  }

  stop(): void {
    if (this.timer) {
      clearTimeout(this.timer)
      clearInterval(this.timer)
      this.timer = null
    }
  }
}
