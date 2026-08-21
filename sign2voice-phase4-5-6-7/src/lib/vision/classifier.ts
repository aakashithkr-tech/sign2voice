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

const DEFAULT_K = 3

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
   * Returns null if there are no reference samples to compare against.
   */
  classify(features: FeatureVector, k: number = DEFAULT_K): ClassificationResult | null {
    if (this.samples.length === 0) return null

    const distances = this.samples
      .map((sample) => ({ sign: sample.sign, distance: featureDistance(features, sample.features) }))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, Math.min(k, this.samples.length))

    const votes = new Map<string, number>()
    for (const { sign } of distances) {
      votes.set(sign, (votes.get(sign) ?? 0) + 1)
    }

    let winner = distances[0].sign
    let winnerVotes = 0
    for (const [sign, count] of votes) {
      if (count > winnerVotes) {
        winner = sign
        winnerVotes = count
      }
    }

    const nearestOfWinner = distances.find((d) => d.sign === winner)!.distance
    // Convert distance to a 0–1 confidence. This curve is a starting point
    // — tune it once real samples show what a "good" match distance is.
    const confidence = Math.max(0, Math.min(1, 1 - nearestOfWinner / 2))

    return { sign: winner, confidence }
  }
}
