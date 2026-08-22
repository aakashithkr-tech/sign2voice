/**
 * Draws the 21 MediaPipe hand landmarks (and the lines connecting them)
 * onto a transparent canvas overlaid on top of the camera feed. Purely
 * cosmetic — gives the person real-time visual confirmation that a hand
 * is being tracked, the same way most public hand-tracking demos do.
 * Never touches classification; it just visualizes whatever
 * `detectHands()` already found.
 */

export type NormalizedLandmark = { x: number; y: number; z: number }

/** Pairs of landmark indices that form the hand "skeleton" (MediaPipe's standard connections). */
const HAND_CONNECTIONS: [number, number][] = [
  // Thumb
  [0, 1], [1, 2], [2, 3], [3, 4],
  // Index finger
  [0, 5], [5, 6], [6, 7], [7, 8],
  // Middle finger
  [5, 9], [9, 10], [10, 11], [11, 12],
  // Ring finger
  [9, 13], [13, 14], [14, 15], [15, 16],
  // Pinky
  [13, 17], [17, 18], [18, 19], [19, 20],
  // Palm base
  [0, 17],
]

/**
 * Clears the canvas and, if any hands are present, draws a skeleton for
 * each one (0, 1, or 2 hands). `hands` is one landmark array per detected
 * hand, in MediaPipe's normalized (0–1) coordinates; canvasWidth/
 * canvasHeight scale them to the actual overlay size. Pass `mirrored:
 * true` when the video feed itself is mirrored (e.g. CSS `scaleX(-1)`
 * for a natural "selfie" view) so the dots line up with what's on screen.
 */
export function drawHandLandmarks(
  ctx: CanvasRenderingContext2D,
  hands: NormalizedLandmark[][] | null | undefined,
  canvasWidth: number,
  canvasHeight: number,
  mirrored = true,
): void {
  ctx.clearRect(0, 0, canvasWidth, canvasHeight)
  if (!hands || hands.length === 0) return

  const toPoint = (point: NormalizedLandmark): [number, number] => {
    const x = mirrored ? (1 - point.x) * canvasWidth : point.x * canvasWidth
    const y = point.y * canvasHeight
    return [x, y]
  }

  for (const landmarks of hands) {
    if (landmarks.length !== 21) continue

    // Connections first so the joint dots render on top.
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.85)' // teal, matches the app's signal-teal accent
    ctx.lineWidth = 2
    for (const [a, b] of HAND_CONNECTIONS) {
      const [ax, ay] = toPoint(landmarks[a])
      const [bx, by] = toPoint(landmarks[b])
      ctx.beginPath()
      ctx.moveTo(ax, ay)
      ctx.lineTo(bx, by)
      ctx.stroke()
    }

    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)'
    for (const point of landmarks) {
      const [x, y] = toPoint(point)
      ctx.beginPath()
      ctx.arc(x, y, 3.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}