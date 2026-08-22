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

/**
 * Mirrors x-coordinates when the detected hand is the left hand, so
 * "handshape" is compared on a consistent canonical hand regardless of
 * which hand the person happens to sign with. Without this, a sign
 * enrolled with the right hand won't match the same sign performed with
 * the left hand — same shape, but every x coordinate is flipped, which
 * looks like a completely different point in feature space to a k-NN
 * classifier. Pass the handedness label MediaPipe reports for the frame
 * ('Left' | 'Right'); omit it if unknown (no mirroring is applied).
 */
export function extractFeatures(landmarks: Landmark[], handedness?: string): FeatureVector | null {
  if (landmarks.length !== 21) return null

  const wrist = landmarks[WRIST_INDEX]
  const middleMcp = landmarks[MIDDLE_MCP_INDEX]

  const scale = Math.hypot(
    middleMcp.x - wrist.x,
    middleMcp.y - wrist.y,
    middleMcp.z - wrist.z,
  )
  if (scale < MIN_SCALE) return null

  const mirror = handedness === 'Left' ? -1 : 1

  const features: number[] = []
  for (const point of landmarks) {
    features.push(
      (mirror * (point.x - wrist.x)) / scale,
      (point.y - wrist.y) / scale,
      (point.z - wrist.z) / scale,
    )
  }
  return features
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