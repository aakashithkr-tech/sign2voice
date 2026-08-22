import { detectHands, detectHandsInImage } from './handLandmarker'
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

  const features = extractFeatures(landmarks.map((p) => ({ x: p.x, y: p.y, z: p.z })))
  if (!features) return null

  return { sign, features }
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
 * a live camera frame. Same feature-extraction path as captureSample —
 * just fed by a still image. Returns null if no hand was detected.
 */
export async function captureSampleFromImageFile(
  file: File,
  sign: string,
): Promise<LabeledSample | null> {
  const image = await loadImageFile(file)
  const result = await detectHandsInImage(image)
  const landmarks = result.landmarks?.[0]
  if (!landmarks) return null

  const features = extractFeatures(landmarks.map((p) => ({ x: p.x, y: p.y, z: p.z })))
  if (!features) return null

  return { sign, features }
}

/**
 * Batch version: runs captureSampleFromImageFile over every file in the
 * list, skipping (and reporting) any where no hand was detected.
 */
export async function captureSamplesFromImageFiles(
  files: File[],
  sign: string,
): Promise<{ samples: LabeledSample[]; skipped: string[] }> {
  const samples: LabeledSample[] = []
  const skipped: string[] = []
  for (const file of files) {
    try {
      const sample = await captureSampleFromImageFile(file, sign)
      if (sample) {
        samples.push(sample)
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

/** Parses a previously exported samples JSON file back into memory. */
export async function loadSamplesFromFile(file: File): Promise<LabeledSample[]> {
  const text = await file.text()
  const parsed = JSON.parse(text)
  if (!Array.isArray(parsed)) throw new Error('Invalid samples file')
  return parsed as LabeledSample[]
}