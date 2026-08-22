import { detectHands, detectHandsInImage } from './handLandmarker'
import {
  assessLandmarkQuality,
  assignHandSlots,
  extractTwoHandFeatures,
  isNearDuplicate,
  type FeatureVector,
  type HandedLandmarks,
} from './features'
import type { LabeledSample } from './classifier'
import type { HandLandmarkerResult } from './handLandmarker'

/**
 * Turns a raw MediaPipe result into the {hand, landmarks} shape
 * extractTwoHandFeatures wants. Uses on-screen position (assignHandSlots),
 * NOT MediaPipe's own handedness label — see assignHandSlots for why.
 * This must stay identical to how mediaPipeRecognizer.ts assigns slots at
 * recognition time, or recorded samples silently stop matching.
 */
function toHandedLandmarks(result: HandLandmarkerResult): HandedLandmarks[] {
  const rawHands = (result.landmarks ?? []).map((landmarks) =>
    landmarks.map((p) => ({ x: p.x, y: p.y, z: p.z })),
  )
  return assignHandSlots(rawHands)
}

export type CaptureOutcome =
  | { status: 'ok'; sample: LabeledSample }
  | { status: 'no_hand' }
  | { status: 'rejected'; reason: string }
  | { status: 'duplicate' }

/**
 * Captures one labeled training sample from the current video frame: runs
 * MediaPipe, checks basic frame quality (Phase 3C), extracts a normalized
 * feature vector, and pairs it with the sign label the person is
 * currently holding in front of the camera.
 *
 * This is the ONLY source of "what does sign X look like" data in the
 * app — there is no built-in gesture database. A real person has to
 * record real examples of themselves signing each supported word.
 *
 * `previousForSign` — the most recently accepted sample for this same
 * sign, if any — lets us reject near-duplicate frames so a continuous
 * capture session doesn't fill the dataset with 40 copies of one static
 * pose (Phase 3C/3D: natural variation over raw volume).
 */
export async function captureSampleWithQuality(
  video: HTMLVideoElement,
  sign: string,
  previousForSign?: FeatureVector,
): Promise<CaptureOutcome> {
  const result = await detectHands(video, performance.now())
  const hands = toHandedLandmarks(result)
  if (hands.length === 0) return { status: 'no_hand' }

  for (const { landmarks } of hands) {
    const quality = assessLandmarkQuality(landmarks)
    if (!quality.ok) return { status: 'rejected', reason: quality.reason ?? 'Low-quality frame.' }
  }

  const features = extractTwoHandFeatures(hands)
  if (!features) return { status: 'rejected', reason: 'Could not extract a stable handshape.' }

  if (previousForSign && isNearDuplicate(features, previousForSign)) {
    return { status: 'duplicate' }
  }

  return { status: 'ok', sample: { sign, features } }
}

/** Back-compat convenience wrapper used by callers that just want the sample or null. */
export async function captureSample(video: HTMLVideoElement, sign: string): Promise<LabeledSample | null> {
  const outcome = await captureSampleWithQuality(video, sign)
  return outcome.status === 'ok' ? outcome.sample : null
}

/** Loads a File (jpeg/png/webp) into an <img> element ready for MediaPipe. */
function loadImageFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not load image file'))
    }
    img.src = url
  })
}

/**
 * Captures one labeled training sample from an uploaded photo instead of
 * a live camera frame. Same feature-extraction + quality-check path as
 * captureSampleWithQuality — just fed by a still image.
 */
export async function captureSampleFromImageFile(file: File, sign: string): Promise<CaptureOutcome> {
  const image = await loadImageFile(file)
  const result = await detectHandsInImage(image)
  const hands = toHandedLandmarks(result)
  if (hands.length === 0) return { status: 'no_hand' }

  for (const { landmarks } of hands) {
    const quality = assessLandmarkQuality(landmarks)
    if (!quality.ok) return { status: 'rejected', reason: quality.reason ?? 'Low-quality frame.' }
  }

  const features = extractTwoHandFeatures(hands)
  if (!features) return { status: 'rejected', reason: 'Could not extract a stable handshape.' }

  return { status: 'ok', sample: { sign, features } }
}

/**
 * Batch version: runs captureSampleFromImageFile over every file in the
 * list, skipping (and reporting why) any that didn't produce a usable
 * sample.
 */
export async function captureSamplesFromImageFiles(
  files: File[],
  sign: string,
): Promise<{ samples: LabeledSample[]; skipped: string[] }> {
  const samples: LabeledSample[] = []
  const skipped: string[] = []
  for (const file of files) {
    try {
      const outcome = await captureSampleFromImageFile(file, sign)
      if (outcome.status === 'ok') {
        samples.push(outcome.sample)
      } else {
        skipped.push(file.name)
      }
    } catch {
      skipped.push(file.name)
    }
  }
  return { samples, skipped }
}

/** Serializes recorded samples to a downloadable JSON file. */
export function downloadSamples(samples: LabeledSample[], filename = 'sign-samples.json'): void {
  const blob = new Blob([JSON.stringify(samples, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function timestampedFilename(prefix: string): string {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  return `${prefix}-${stamp}.json`
}

/**
 * Phase 4/12 safety net: before any operation that replaces the working
 * sample set (import overwrite, balancing, clearing), download a
 * timestamped backup of what's currently loaded so a bad import or an
 * over-aggressive balance pass is always recoverable.
 */
export function backupSamples(samples: LabeledSample[]): void {
  if (samples.length === 0) return
  downloadSamples(samples, timestampedFilename('sign-samples-backup'))
}

/**
 * Parses a previously exported samples JSON file back into memory.
 * Accepts either a bare array (this tool's own export format) or
 * `{ "samples": [...] }` (the production signSamples.json shape), so
 * round-tripping the production dataset through the studio just works.
 */
export async function loadSamplesFromFile(file: File): Promise<LabeledSample[]> {
  const text = await file.text()
  const parsed = JSON.parse(text)
  const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.samples) ? parsed.samples : null
  if (!list) throw new Error('Invalid samples file')
  for (const entry of list) {
    if (typeof entry?.sign !== 'string' || !Array.isArray(entry?.features)) {
      throw new Error('Malformed sample in file')
    }
  }
  return list as LabeledSample[]
}

/**
 * Exports in the exact shape the production recognizer reads:
 * src/data/signSamples.json is a bare array (imported directly and cast
 * to LabeledSample[] in src/pages/Translate.tsx) — NOT wrapped in a
 * `{ "samples": [...] }` object. Wrapping it would silently break
 * SignClassifier's constructor at runtime (spreading a non-array).
 */
export function downloadProductionDataset(samples: LabeledSample[]): void {
  const blob = new Blob([JSON.stringify(samples, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'signSamples.json'
  link.click()
  URL.revokeObjectURL(url)
}

export type BalanceResult = {
  balanced: LabeledSample[]
  removedDuplicates: number
  cappedFrom: Map<string, number>
}

/**
 * Phase 4 dataset balancing: drops near-duplicate samples within each
 * sign (keeping the first occurrence), then caps every sign at
 * `targetPerSign` so one over-collected sign can't dominate the k-NN
 * vote. Never touches signs below the target — this balances down, it
 * never fabricates samples to bring a thin sign up.
 */
export function balanceDataset(samples: LabeledSample[], targetPerSign = 45): BalanceResult {
  const bySign = new Map<string, LabeledSample[]>()
  for (const sample of samples) {
    const list = bySign.get(sample.sign) ?? []
    list.push(sample)
    bySign.set(sample.sign, list)
  }

  let removedDuplicates = 0
  const cappedFrom = new Map<string, number>()
  const balanced: LabeledSample[] = []

  for (const [sign, list] of bySign) {
    const deduped: LabeledSample[] = []
    for (const sample of list) {
      const dup = deduped.some((kept) => isNearDuplicate(sample.features, kept.features, 0.02))
      if (dup) {
        removedDuplicates += 1
      } else {
        deduped.push(sample)
      }
    }

    if (deduped.length > targetPerSign) {
      cappedFrom.set(sign, deduped.length)
      // Evenly spaced sampling across the recorded set rather than
      // first-N, so capping keeps whatever natural variation was spread
      // across the whole capture session instead of just the earliest
      // frames.
      const stride = deduped.length / targetPerSign
      for (let i = 0; i < targetPerSign; i++) {
        balanced.push(deduped[Math.floor(i * stride)])
      }
    } else {
      balanced.push(...deduped)
    }
  }

  return { balanced, removedDuplicates, cappedFrom }
}