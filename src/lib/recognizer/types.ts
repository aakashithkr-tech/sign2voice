/**
 * Contract for anything that recognizes ISL signs from a camera feed.
 *
 * Phase 3 ships `MockSignRecognizer`, which emits fake detections on a
 * timer so the UI can be built and tested end-to-end. Phase 5 will add a
 * `MediaPipeSignRecognizer` (or similar) that implements this same
 * interface using real hand-landmark inference. The rest of the app only
 * ever talks to this interface, so swapping the implementation later
 * requires no changes to components or hooks.
 */

export type RecognizedSign = {
  /** Vocabulary label, e.g. "WATER". Always one of the supported signs. */
  sign: string
  /** Model confidence for this detection, in the range 0–1. */
  confidence: number
  /** ISO timestamp of when the detection occurred. */
  timestamp: string
}

export type RecognizerStatus = 'idle' | 'initializing' | 'active' | 'error'

export type RecognizerCallbacks = {
  onDetect: (result: RecognizedSign) => void
  onStatusChange?: (status: RecognizerStatus) => void
  /** Called with a user-safe message if the recognizer fails to start/run. */
  onError?: (message: string) => void
  /**
   * Optional: called when a hand is visible and held steady, but doesn't
   * match any trained sign with enough confidence. Added in Phase 5 for
   * MediaPipeSignRecognizer; MockSignRecognizer never calls it.
   */
  onUnsupported?: (confidence: number) => void
}

export interface SignRecognizer {
  start(callbacks: RecognizerCallbacks): void
  stop(): void
}
