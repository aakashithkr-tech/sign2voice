import type { RecognizerCallbacks, SignRecognizer } from '../recognizer/types'
import { detectHands } from './handLandmarker'
import { extractTwoHandFeatures, type HandedLandmarks } from './features'
import { SignClassifier } from './classifier'

/** Minimum classifier confidence to treat a handshape as a real match. */
const CONFIDENCE_THRESHOLD = 0.6
/** How long a matching handshape must be held before we call onDetect. */
const STABLE_HOLD_MS = 600
/** Fraction of frames in the hold window that must agree on one sign. */
const STABILITY_RATIO = 0.7
/** Minimum time before the same sign can be emitted again back-to-back. */
const REPEAT_COOLDOWN_MS = 1200
/** Target loop rate — MediaPipe doesn't need a full 60fps to feel live. */
const FRAME_INTERVAL_MS = 120

type WindowEntry = { sign: string; confidence: number; time: number }

/**
 * Real ISL sign recognizer: camera frames -> MediaPipe hand landmarks ->
 * normalized feature vector -> SignClassifier -> a stable, debounced
 * stream of RecognizedSign events. Implements the same SignRecognizer
 * interface as MockSignRecognizer, so nothing else in the app needs to
 * change to use it.
 *
 * Needs a classifier that already has trained samples — see
 * src/lib/vision/enrollment.ts and the /dev/vision harness for how those
 * get recorded. With zero samples this recognizer will run but never
 * detect anything, which is intentional: we never fabricate reference
 * gestures.
 */
export class MediaPipeSignRecognizer implements SignRecognizer {
  private videoRef: React.RefObject<HTMLVideoElement | null>
  private classifier: SignClassifier
  private rafId: number | null = null
  private lastFrameTime = 0
  private running = false

  private window: WindowEntry[] = []
  private lastEmittedSign: string | null = null
  private lastEmitTime = 0

  constructor(videoRef: React.RefObject<HTMLVideoElement | null>, classifier: SignClassifier) {
    this.videoRef = videoRef
    this.classifier = classifier
  }

  start(callbacks: RecognizerCallbacks): void {
    if (this.running) return
    this.running = true
    this.window = []
    this.lastEmittedSign = null
    this.lastEmitTime = 0

    callbacks.onStatusChange?.('initializing')

    const video = this.videoRef.current
    if (!video) {
      this.running = false
      callbacks.onStatusChange?.('error')
      callbacks.onError?.('Camera isn\u2019t ready yet. Start the camera first, then try again.')
      return
    }

    const loop = async (now: number) => {
      if (!this.running) return

      if (now - this.lastFrameTime >= FRAME_INTERVAL_MS) {
        this.lastFrameTime = now
        try {
          await this.processFrame(now, callbacks)
        } catch {
          // A single bad frame shouldn't kill the session — surface a
          // user-safe message and keep the loop running.
          callbacks.onError?.('Sign recognition hit a snag. Trying to keep going.')
        }
      }

      if (this.running) {
        this.rafId = requestAnimationFrame(loop)
      }
    }

    // First run also confirms the model loads; report status accordingly.
    detectHands(video, performance.now())
      .then(() => {
        callbacks.onStatusChange?.('active')
        this.rafId = requestAnimationFrame(loop)
      })
      .catch(() => {
        this.running = false
        callbacks.onStatusChange?.('error')
        callbacks.onError?.('Couldn\u2019t load the hand-recognition model. Check your connection and try again.')
      })
  }

  stop(): void {
    this.running = false
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    this.window = []
  }

  private async processFrame(now: number, callbacks: RecognizerCallbacks): Promise<void> {
    const video = this.videoRef.current
    if (!video || video.readyState < 2) return

    const result = await detectHands(video, now)
    const rawHands = result.landmarks ?? []
    callbacks.onLandmarks?.(rawHands.length ? rawHands : null)

    if (rawHands.length === 0) {
      // No hand in view — nothing to classify. Let a stale window expire
      // rather than clearing it instantly, so a brief tracking dropout
      // mid-sign doesn't reset progress.
      this.pruneWindow(now)
      return
    }

    const hands: HandedLandmarks[] = rawHands.map((landmarks, i) => ({
      hand: (result.handedness?.[i]?.[0]?.categoryName as 'Left' | 'Right') ?? 'Right',
      landmarks: landmarks.map((point) => ({ x: point.x, y: point.y, z: point.z })),
    }))

    const features = extractTwoHandFeatures(hands)
    if (!features) return

    const classification = this.classifier.classify(features)

    if (!classification || classification.confidence < CONFIDENCE_THRESHOLD) {
      callbacks.onUnsupported?.(classification?.confidence ?? 0)
      this.pruneWindow(now)
      return
    }

    this.window.push({ sign: classification.sign, confidence: classification.confidence, time: now })
    this.pruneWindow(now)
    this.maybeEmit(now, callbacks)
  }

  /** Drops window entries older than the stability hold duration. */
  private pruneWindow(now: number): void {
    this.window = this.window.filter((entry) => now - entry.time <= STABLE_HOLD_MS)
  }

  private maybeEmit(now: number, callbacks: RecognizerCallbacks): void {
    if (this.window.length === 0) return

    const counts = new Map<string, { count: number; confidenceSum: number }>()
    for (const entry of this.window) {
      const bucket = counts.get(entry.sign) ?? { count: 0, confidenceSum: 0 }
      bucket.count += 1
      bucket.confidenceSum += entry.confidence
      counts.set(entry.sign, bucket)
    }

    let winner: string | null = null
    let winnerCount = 0
    let winnerConfidenceSum = 0
    for (const [sign, bucket] of counts) {
      if (bucket.count > winnerCount) {
        winner = sign
        winnerCount = bucket.count
        winnerConfidenceSum = bucket.confidenceSum
      }
    }
    if (!winner) return

    const oldestInWindow = this.window[0].time
    const heldLongEnough = now - oldestInWindow >= STABLE_HOLD_MS * 0.8
    const stableEnough = winnerCount / this.window.length >= STABILITY_RATIO
    const notARepeatTooSoon =
      winner !== this.lastEmittedSign || now - this.lastEmitTime >= REPEAT_COOLDOWN_MS

    if (heldLongEnough && stableEnough && notARepeatTooSoon) {
      callbacks.onDetect({
        sign: winner,
        confidence: Math.round((winnerConfidenceSum / winnerCount) * 100) / 100,
        timestamp: new Date().toISOString(),
      })
      this.lastEmittedSign = winner
      this.lastEmitTime = now
      this.window = []
    }
  }
}