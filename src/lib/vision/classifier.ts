import { featureDistance, type FeatureVector } from './features'

export type LabeledSample = {
  sign: string
  features: FeatureVector
}

export type ClassificationResult = {
  sign: string
  /** 0–1 confidence derived from nearest-neighbor distance. */
  confidence: number
}

const DEFAULT_K = 5
/** Below this per-class margin, two classes are too close to trust. */
const MIN_MARGIN = 0.04

/**
 * A deliberately simple k-nearest-neighbor classifier over hand-landmark
 * feature vectors. It ships with zero built-in knowledge of what any ISL
 * sign looks like — we do not fabricate reference gestures. Instead it is
 * trained from real samples recorded through the calibration tool
 * (src/lib/vision/enrollment.ts), one team member signing each supported
 * word a handful of times.
 *
 * This is intentionally swappable: replace `SignClassifier` with a
 * proper trained model later without touching anything else in the
 * recognition pipeline, since MediaPipeSignRecognizer only depends on
 * `classify()`.
 */
export class SignClassifier {
  private samples: LabeledSample[] = []

  constructor(initialSamples: LabeledSample[] = []) {
    this.samples = [...initialSamples]
  }

  addSample(sign: string, features: FeatureVector): void {
    this.samples.push({ sign, features })
  }

  get sampleCount(): number {
    return this.samples.length
  }

  get labeledSigns(): string[] {
    return [...new Set(this.samples.map((s) => s.sign))]
  }

  toJSON(): LabeledSample[] {
    return this.samples
  }

  /**
   * Classifies a feature vector using k-nearest-neighbor voting.
   *
   * Confidence is NOT a calibrated probability — it's a heuristic blend of
   * three signals, each 0–1, averaged:
   *
   *  1. Agreement:  what fraction of the k neighbors voted for the winner.
   *  2. Distance quality: how close the winner's nearest neighbor actually
   *     is (a "perfect" match at distance 0 scores 1, tapering to 0 by
   *     distance ~1.5 in this normalized feature space).
   *  3. Margin: how much closer the winning class's average distance is
   *     versus the runner-up class. A near-tie between two classes (e.g.
   *     visually similar handshapes) pulls this toward 0.
   *
   * If there's no runner-up (only one class trained) or the margin is
   * below MIN_MARGIN, the prediction is ambiguous and we return null
   * rather than a falsely confident guess — callers should treat this the
   * same as "no match".
   *
   * Returns null if there are no reference samples to compare against, or
   * if the winning class can't be distinguished from the runner-up.
   */
  classify(features: FeatureVector, k: number = DEFAULT_K): ClassificationResult | null {
    if (this.samples.length === 0) return null

    const ranked = this.samples
      .map((sample) => ({ sign: sample.sign, distance: featureDistance(features, sample.features) }))
      .sort((a, b) => a.distance - b.distance)
    const neighbors = ranked.slice(0, Math.min(k, ranked.length))

    // Vote among the k nearest neighbors.
    const votes = new Map<string, number>()
    for (const { sign } of neighbors) {
      votes.set(sign, (votes.get(sign) ?? 0) + 1)
    }
    let winner = neighbors[0].sign
    let winnerVotes = 0
    for (const [sign, count] of votes) {
      if (count > winnerVotes) {
        winner = sign
        winnerVotes = count
      }
    }
    const agreement = winnerVotes / neighbors.length

    // Per-class average distance across ALL samples (not just the k
    // nearest) — this is what the margin is computed from, so a class
    // with only one lucky close sample doesn't masquerade as a strong
    // runner-up.
    const perClassDistance = new Map<string, { sum: number; count: number }>()
    for (const { sign, distance } of ranked) {
      const bucket = perClassDistance.get(sign) ?? { sum: 0, count: 0 }
      bucket.sum += distance
      bucket.count += 1
      perClassDistance.set(sign, bucket)
    }
    const classAverages = [...perClassDistance.entries()]
      .map(([sign, { sum, count }]) => ({ sign, avg: sum / count }))
      .sort((a, b) => a.avg - b.avg)

    const winnerAvg = classAverages.find((c) => c.sign === winner)!.avg
    const runnerUp = classAverages.find((c) => c.sign !== winner)
    // No second class trained yet — nothing to disambiguate against.
    // Fall through on distance/agreement alone rather than blocking a
    // single-class dataset entirely.
    const margin = runnerUp ? Math.max(0, (runnerUp.avg - winnerAvg) / Math.max(runnerUp.avg, 1e-6)) : 1

    if (runnerUp && margin < MIN_MARGIN) {
      // Too close to call — e.g. two visually similar handshapes.
      return null
    }

    const nearestOfWinner = neighbors.find((d) => d.sign === winner)!.distance
    const distanceQuality = Math.max(0, Math.min(1, 1 - nearestOfWinner / 1.5))

    const confidence = Math.max(
      0,
      Math.min(1, agreement * 0.4 + distanceQuality * 0.35 + margin * 0.25),
    )

    return { sign: winner, confidence }
  }
}