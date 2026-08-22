import { detectHands } from './handLandmarker'
import { extractFeatures } from './features'
import type { LabeledSample } from './classifier'

/**
 * Captures one labeled training sample from the current video frame: runs
 * MediaPipe, extracts a normalized feature vector, and pairs it with the
 * sign label the person is currently holding in front of the camera.
 *
 * This is the ONLY source of "what does sign X look like" data in the
 * app — there is no built-in gesture database. A real person has to
 * record real examples of themselves signing each supported word.
 * Returns null if no hand was detected in the frame.
 */
export async function captureSample(
  video: HTMLVideoElement,
  sign: string,
): Promise<LabeledSample | null> {
  const result = await detectHands(video, performance.now())
  const landmarks = result.landmarks?.[0]
  if (!landmarks) return null

  const handedness = result.handedness?.[0]?.[0]?.categoryName
  const features = extractFeatures(
    landmarks.map((p) => ({ x: p.x, y: p.y, z: p.z })),
    handedness,
  )
  if (!features) return null

  return { sign, features }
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

/** Parses a previously exported samples JSON file back into memory. */
export async function loadSamplesFromFile(file: File): Promise<LabeledSample[]> {
  const text = await file.text()
  const parsed = JSON.parse(text)
  if (!Array.isArray(parsed)) throw new Error('Invalid samples file')
  return parsed as LabeledSample[]
}