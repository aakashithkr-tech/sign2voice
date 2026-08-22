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

// With distance-weighting, a slightly larger k is safe and helps smooth
// out one noisy landmark frame — nearer neighbors still dominate the vote.
const DEFAULT_K = 5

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
   * Classifies a feature vector using distance-weighted k-nearest-neighbor
   * voting. Returns null if there are no reference samples to compare
   * against.
   *
   * Weighted (rather than plain majority) voting matters a lot at
   * hackathon sample sizes (~8-10 per sign): with plain majority voting,
   * two so-so matches from the wrong sign can outvote one excellent match
   * from the right sign. Weighting each neighbor's vote by how close it
   * actually is fixes that — a very close single match can still win
   * against several mediocre ones.
   */
  classify(features: FeatureVector, k: number = DEFAULT_K): ClassificationResult | null {
    if (this.samples.length === 0) return null

    const distances = this.samples
      .map((sample) => ({ sign: sample.sign, distance: featureDistance(features, sample.features) }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, Math.min(k, this.samples.length))

    // Inverse-distance weighting: closer neighbors get more say. The
    // epsilon avoids a divide-by-zero on a near-exact match.
    const EPSILON = 1e-6
    const weights = new Map<string, number>()
    for (const { sign, distance } of distances) {
      const weight = 1 / (distance + EPSILON)
      weights.set(sign, (weights.get(sign) ?? 0) + weight)
    }

    let winner = distances[0].sign
    let winnerWeight = 0
    for (const [sign, weight] of weights) {
      if (weight > winnerWeight) {
        winner = sign
        winnerWeight = weight
      }
    }

    const nearestOfWinner = distances.find((d) => d.sign === winner)!.distance
    // Convert distance to a 0–1 confidence. This curve is a starting point
    // — tune it once real samples show what a "good" match distance is.
    const confidence = Math.max(0, Math.min(1, 1 - nearestOfWinner / 2))

    return { sign: winner, confidence }
  }
}