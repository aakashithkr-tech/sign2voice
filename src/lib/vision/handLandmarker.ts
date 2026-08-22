import {
  FilesetResolver,
  HandLandmarker,
  type HandLandmarkerResult,
} from '@mediapipe/tasks-vision'

const WASM_BASE_URL =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'

let landmarkerPromise: Promise<HandLandmarker> | null = null

/**
 * Lazily creates (and caches) a single MediaPipe HandLandmarker instance
 * running in VIDEO mode. The model file and WASM runtime load from
 * Google's public CDN on first use — nothing is bundled, keeping the app
 * small, and nothing about the video frame ever leaves the browser.
 */
function getLandmarker(): Promise<HandLandmarker> {
  if (!landmarkerPromise) {
    landmarkerPromise = FilesetResolver.forVisionTasks(WASM_BASE_URL).then((vision) =>
      HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: MODEL_URL,
          // CPU rather than GPU: the GPU delegate silently returns zero
          // detections (no error thrown) on a meaningful slice of
          // Windows/Chrome GPU + driver combinations, which is
          // indistinguishable from "no hand in frame" to the user. CPU is
          // slightly slower but reliable everywhere, and fast enough at
          // single-hand, single-frame detection for this use case.
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        // Two hands: many ISL signs use both, and single-hand signs still
        // work fine (the second slot is just empty in that case).
        numHands: 2,
      }),
    )
  }
  return landmarkerPromise
}

export type { HandLandmarkerResult }

/**
 * Detects hand landmarks in a single video frame. Call this once per
 * animation frame with a monotonically increasing timestamp (ms).
 * Returns null landmarks when no hand is currently in view.
 */
export async function detectHands(
  video: HTMLVideoElement,
  timestampMs: number,
): Promise<HandLandmarkerResult> {
  const landmarker = await getLandmarker()
  return landmarker.detectForVideo(video, timestampMs)
}

/**
 * Detects hand landmarks in a single still image (e.g. an uploaded photo).
 * Reuses the same VIDEO-mode landmarker as detectHands — MediaPipe's
 * detectForVideo accepts any ImageSource (image, canvas, or video
 * element), it just needs a monotonically increasing timestamp, which we
 * fake here since there's no real video clock for a static photo.
 */
let lastImageTimestamp = 0
export async function detectHandsInImage(
  image: HTMLImageElement,
): Promise<HandLandmarkerResult> {
  const landmarker = await getLandmarker()
  lastImageTimestamp += 1
  return landmarker.detectForVideo(image, lastImageTimestamp)
}

/** Releases the underlying MediaPipe task graph and GPU/WASM resources. */
export async function disposeLandmarker(): Promise<void> {
  if (!landmarkerPromise) return
  const landmarker = await landmarkerPromise
  landmarker.close()
  landmarkerPromise = null
}