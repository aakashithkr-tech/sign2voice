/**
 * Turns the 21 raw (x, y, z) hand landmarks MediaPipe returns into a
 * classifier-ready feature vector.
 *
 * Raw landmark coordinates are normalized to the video frame, so the same
 * handshape produces very different numbers depending on where the hand
 * is in frame or how close it is to the camera. We remove that by:
 *
 *  1. Translating everything relative to the wrist (landmark 0), so hand
 *     position in frame doesn't matter.
 *  2. Scaling by the distance from the wrist to the middle-finger MCP
 *     joint (landmark 9), so distance from the camera doesn't matter.
 *
 * The result is a 63-length vector (21 points x, y, z) that mainly
 * reflects handshape — which is what a static-sign classifier needs.
 */

export type Landmark = { x: number; y: number; z: number }

export type FeatureVector = number[]

const WRIST_INDEX = 0
const MIDDLE_MCP_INDEX = 9
const MIN_SCALE = 1e-6

export function extractFeatures(landmarks: Landmark[]): FeatureVector | null {
  if (landmarks.length !== 21) return null

  const wrist = landmarks[WRIST_INDEX]
  const middleMcp = landmarks[MIDDLE_MCP_INDEX]

  const scale = Math.hypot(
    middleMcp.x - wrist.x,
    middleMcp.y - wrist.y,
    middleMcp.z - wrist.z,
  )
  if (scale < MIN_SCALE) return null

  const features: number[] = []
  for (const point of landmarks) {
    features.push(
      (point.x - wrist.x) / scale,
      (point.y - wrist.y) / scale,
      (point.z - wrist.z) / scale,
    )
  }
  return features
}

/** One detected hand, tagged with which slot it goes in (see assignHandSlots). */
export type HandedLandmarks = { hand: 'Left' | 'Right'; landmarks: Landmark[] }

/**
 * Assigns each detected hand to a 'Left'/'Right' slot by ON-SCREEN
 * position (wrist x-coordinate), NOT by MediaPipe's own `handedness`
 * label.
 *
 * Why: MediaPipe's Left/Right label is computed from the raw camera
 * frame, which is not necessarily mirrored the same way the on-screen
 * preview is. Depending on the browser/OS/camera, the same physical hand
 * can get labeled differently across sessions — which silently breaks
 * matching against previously-recorded samples (a sign trained with the
 * hand in the "Right" slot won't match live input if that same hand now
 * lands in the "Left" slot). Position-based assignment is deterministic
 * and matches what's visually on screen every time.
 *
 * With exactly one hand, it always goes in the 'Right' slot — this is
 * the convention used when migrating older single-hand-only training
 * data, so single-hand signs keep matching regardless of which physical
 * hand or side of the frame is used.
 */
export function assignHandSlots(hands: Landmark[][]): HandedLandmarks[] {
  if (hands.length <= 1) {
    return hands.map((landmarks) => ({ hand: 'Right' as const, landmarks }))
  }

  // Two (or more — just take the first two) hands: leftmost on screen -> Left slot.
  const sorted = [...hands].sort((a, b) => a[WRIST_INDEX].x - b[WRIST_INDEX].x)
  return [
    { hand: 'Left' as const, landmarks: sorted[0] },
    { hand: 'Right' as const, landmarks: sorted[1] },
  ]
}

/** Zero-filled stand-in for a hand that wasn't in frame — same length as a real single-hand vector. */
const EMPTY_HAND_FEATURES: FeatureVector = new Array(21 * 3).fill(0)

/**
 * Two-hand version of extractFeatures. Builds a single 126-length vector
 * by concatenating [left-hand features, right-hand features] in a fixed
 * order — fixed regardless of which hand MediaPipe happened to report
 * first, so the classifier always compares like-for-like. Whichever hand
 * isn't visible is zero-filled rather than omitted, so one-hand and
 * two-hand signs both produce vectors of the same length.
 *
 * Returns null only if a hand that WAS detected fails feature extraction
 * (e.g. degenerate/zero-scale landmarks) — zero, one, or two hands in
 * frame are all otherwise valid inputs.
 */
export function extractTwoHandFeatures(hands: HandedLandmarks[]): FeatureVector | null {
  let left: FeatureVector | null = null
  let right: FeatureVector | null = null

  for (const { hand, landmarks } of hands) {
    const features = extractFeatures(landmarks)
    if (!features) return null
    if (hand === 'Left') left = features
    else right = features
  }

  return [...(left ?? EMPTY_HAND_FEATURES), ...(right ?? EMPTY_HAND_FEATURES)]
}

/** Euclidean distance between two feature vectors of equal length. */
export function featureDistance(a: FeatureVector, b: FeatureVector): number {
  let sum = 0
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i]
    sum += diff * diff
  }
  return Math.sqrt(sum)
}

export type LandmarkQuality = {
  ok: boolean
  /** Human-readable reason when ok is false — shown directly in the UI. */
  reason: string | null
}

/** How close (0–1, frame-normalized) a landmark can get to the edge before we reject the frame. */
const EDGE_MARGIN = 0.03
/** Minimum bounding-box diagonal (frame-normalized) — rejects a hand that's too small/far away. */
const MIN_HAND_SPAN = 0.12

/**
 * Cheap geometric sanity checks on a raw landmark set, run BEFORE feature
 * extraction, so the training studio can tell someone *why* a frame was
 * rejected instead of silently dropping it. This is not a substitute for
 * MediaPipe's own detection confidence — it catches frames where a hand
 * WAS detected but the capture is still unusable (clipped by the frame
 * edge, too small/far to carry real handshape detail).
 */
export function assessLandmarkQuality(landmarks: { x: number; y: number }[]): LandmarkQuality {
  if (landmarks.length !== 21) return { ok: false, reason: 'Hand not fully visible.' }

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const { x, y } of landmarks) {
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }

  if (minX < EDGE_MARGIN || minY < EDGE_MARGIN || maxX > 1 - EDGE_MARGIN || maxY > 1 - EDGE_MARGIN) {
    return { ok: false, reason: 'Hand is too close to the frame edge — move it toward center.' }
  }

  const span = Math.hypot(maxX - minX, maxY - minY)
  if (span < MIN_HAND_SPAN) {
    return { ok: false, reason: 'Hand is too small/far — move closer to the camera.' }
  }

  return { ok: true, reason: null }
}

/**
 * True if `features` is near-identical to `previous` — used to avoid
 * padding the dataset with dozens of frames of a completely static hand
 * during continuous capture. A small threshold so genuine natural
 * variation (slight angle/position drift) still gets recorded.
 */
export function isNearDuplicate(features: FeatureVector, previous: FeatureVector, threshold = 0.04): boolean {
  return featureDistance(features, previous) < threshold
}