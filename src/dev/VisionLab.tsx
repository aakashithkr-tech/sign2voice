import { useMemo, useRef, useState } from 'react'
import { CameraPreview } from '../components/translate/CameraPreview'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { useCamera } from '../hooks/useCamera'
import { useSignRecognizer } from '../hooks/useSignRecognizer'
import { supportedVocabulary } from '../data/vocabulary'
import { SignClassifier, type LabeledSample } from '../lib/vision/classifier'
import { MediaPipeSignRecognizer } from '../lib/vision/mediaPipeRecognizer'
import {
  captureSample,
  captureSamplesFromImageFiles,
  downloadSamples,
  loadSamplesFromFile,
} from '../lib/vision/enrollment'

/**
 * NOT part of the main app flow. This is an internal tool for building
 * and sanity-checking the Phase 5 recognition pipeline:
 *
 *   1. Record a handful of samples per sign (hold the shape, hit
 *      "Capture", repeat ~8-10x per sign from slightly different angles).
 *   2. Export the recorded samples to a JSON file and commit it as the
 *      project's trained sample set (e.g. src/data/signSamples.json).
 *   3. Run live recognition against whatever's currently loaded to see
 *      how well it holds up.
 *
 * Wiring the real recognizer into the actual /translate page (replacing
 * MockSignRecognizer) happens in Phase 10, once there's a real sample
 * set worth shipping.
 */
export function VisionLab() {
  const camera = useCamera()
  const [samples, setSamples] = useState<LabeledSample[]>([])
  const [captureLabel, setCaptureLabel] = useState(supportedVocabulary[0]?.sign ?? '')
  const [captureMessage, setCaptureMessage] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const photoInputRef = useRef<HTMLInputElement | null>(null)

  const classifier = useMemo(() => new SignClassifier(samples), [samples])
  const recognizer = useMemo(
    () => new MediaPipeSignRecognizer(camera.videoRef, classifier),
    [camera.videoRef, classifier],
  )
  const { status, current, sequence, error, start, stop, clear } = useSignRecognizer(recognizer)

  const sampleCountsBySign = useMemo(() => {
    const counts = new Map<string, number>()
    for (const s of samples) counts.set(s.sign, (counts.get(s.sign) ?? 0) + 1)
    return counts
  }, [samples])

  const handleCapture = async () => {
    if (!camera.videoRef.current || camera.state !== 'active') {
      setCaptureMessage('Start the camera first.')
      return
    }
    try {
      const sample = await captureSample(camera.videoRef.current, captureLabel)
      if (!sample) {
        setCaptureMessage('No hand detected — hold your hand clearly in frame and try again.')
        return
      }
      setSamples((prev) => [...prev, sample])
      setCaptureMessage(`Captured "${captureLabel}" (${sampleCountsBySign.get(captureLabel) ?? 0} + 1 total).`)
    } catch (err) {
      // Surface real failures (model/network load issues, etc.) distinctly
      // from "no hand in frame" so they're not mistaken for a framing
      // problem — these need a different fix (retry, check connection).
      const message = err instanceof Error ? err.message : String(err)
      setCaptureMessage(`Recognition engine error: ${message}. Try reloading the page.`)
    }
  }

  const handleImport = async (file: File) => {
    try {
      const imported = await loadSamplesFromFile(file)
      setSamples((prev) => [...prev, ...imported])
      setCaptureMessage(`Imported ${imported.length} samples.`)
    } catch {
      setCaptureMessage('That file doesn\u2019t look like a valid samples export.')
    }
  }

  const handlePhotoImport = async (files: FileList) => {
    setCaptureMessage(`Processing ${files.length} photo(s)\u2026`)
    const { samples: imported, skipped } = await captureSamplesFromImageFiles(
      Array.from(files),
      captureLabel,
    )
    setSamples((prev) => [...prev, ...imported])
    const skippedNote =
      skipped.length > 0 ? ` (${skipped.length} skipped \u2014 no hand detected: ${skipped.join(', ')})` : ''
    setCaptureMessage(`Added ${imported.length} sample(s) from photos for "${captureLabel}".${skippedNote}`)
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <Badge tone="amber">Internal dev tool — not linked from the main app</Badge>
      <h1 className="mt-4 font-display text-3xl font-semibold text-ink">Vision Lab</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-soft">
        Record real training samples per sign, then test live recognition. Nothing here is
        wired into the actual product yet — it's a workbench for building the Phase 5
        pipeline (MediaPipe landmarks → feature extraction → k-NN classifier).
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          <CameraPreview
            videoRef={camera.videoRef}
            state={camera.state}
            onStart={camera.start}
            onStop={() => {
              stop()
              camera.stop()
            }}
          />

          <div className="rounded-xl border border-line bg-white p-4">
            <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">
              1. Record training samples
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select
                value={captureLabel}
                onChange={(e) => setCaptureLabel(e.target.value)}
                className="rounded-full border border-line px-3 py-2 text-sm"
              >
                {supportedVocabulary.map((entry) => (
                  <option key={entry.sign} value={entry.sign}>
                    {entry.sign} ({sampleCountsBySign.get(entry.sign) ?? 0} samples)
                  </option>
                ))}
              </select>
              <Button variant="secondary" onClick={handleCapture} disabled={camera.state !== 'active'}>
                Capture sample
              </Button>
            </div>
            {captureMessage && <p className="mt-2 text-xs text-ink-soft">{captureMessage}</p>}

            <div className="mt-4 flex flex-wrap gap-2">
              <Button
                variant="ghost"
                onClick={() => downloadSamples(samples)}
                disabled={samples.length === 0}
              >
                Export {samples.length} samples
              </Button>
              <Button variant="ghost" onClick={() => fileInputRef.current?.click()}>
                Import samples (.json)
              </Button>
              <Button variant="ghost" onClick={() => photoInputRef.current?.click()}>
                Import from photos
              </Button>
              <Button variant="ghost" onClick={() => setSamples([])} disabled={samples.length === 0}>
                Clear samples
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void handleImport(file)
                  e.target.value = ''
                }}
              />
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                multiple
                className="hidden"
                onChange={(e) => {
                  const files = e.target.files
                  if (files && files.length > 0) void handlePhotoImport(files)
                  e.target.value = ''
                }}
              />
            </div>
            <p className="mt-1 text-[11px] text-ink-soft">
              "Import from photos" runs each photo through the same hand-detection pipeline as
              the live camera, using the sign selected in the dropdown above. Pick clear,
              well-lit photos with one hand visible.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-line bg-white p-4">
            <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">
              2. Test live recognition
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                variant="primary"
                onClick={start}
                disabled={camera.state !== 'active' || classifier.sampleCount === 0}
              >
                Start recognition
              </Button>
              <Button variant="ghost" onClick={stop}>
                Stop
              </Button>
              <Button variant="ghost" onClick={clear} disabled={sequence.length === 0}>
                Clear sequence
              </Button>
            </div>
            {classifier.sampleCount === 0 && (
              <p className="mt-2 text-xs text-ink-soft">
                Record at least a few samples above before starting recognition — there's
                nothing to compare against yet.
              </p>
            )}
            <p className="mt-3 text-sm text-ink">
              Status: <span className="font-mono">{status}</span>
            </p>
            {error && <p className="mt-1 text-sm text-signal-amber">{error}</p>}
            {current && (
              <p className="mt-1 text-sm text-ink-soft">
                Last detection: <strong>{current.sign}</strong> ({Math.round(current.confidence * 100)}%)
              </p>
            )}
          </div>

          <div className="rounded-xl border border-line bg-white p-4">
            <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">Sequence</p>
            {sequence.length === 0 ? (
              <p className="mt-2 text-sm text-ink-soft">No signs recognized yet.</p>
            ) : (
              <ol className="mt-2 flex flex-wrap gap-2">
                {sequence.map((s, i) => (
                  <li key={i} className="rounded-full border border-line px-3 py-1 text-sm">
                    {s.sign}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
