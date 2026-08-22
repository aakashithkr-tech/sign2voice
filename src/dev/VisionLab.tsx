import { useEffect, useMemo, useRef, useState } from 'react'
import { CameraPreview } from '../components/translate/CameraPreview'
import { Button } from '../components/ui/Button'
import { Badge } from '../components/ui/Badge'
import { useCamera } from '../hooks/useCamera'
import { useSignRecognizer } from '../hooks/useSignRecognizer'
import { supportedVocabulary, ISL_REFERENCE_URL, ISL_REFERENCE_LABEL } from '../data/vocabulary'
import { SignClassifier, type LabeledSample } from '../lib/vision/classifier'
import { MediaPipeSignRecognizer } from '../lib/vision/mediaPipeRecognizer'
import type { FeatureVector } from '../lib/vision/features'
import {
  captureSampleWithQuality,
  captureSamplesFromImageFiles,
  downloadSamples,
  downloadProductionDataset,
  backupSamples,
  loadSamplesFromFile,
  balanceDataset,
} from '../lib/vision/enrollment'

/** Phase 3E target — 40 high-quality samples per sign, 30–50 acceptable band. */
const TARGET_SAMPLES = 40
/** Minimum spacing between auto-accepted continuous-capture frames (Phase 3B timing gap). */
const CAPTURE_GAP_MS = 450

type QualityMessage = { ok: boolean; text: string }
type EvalVerdict = 'correct' | 'incorrect' | 'uncertain'

/**
 * /dev/vision — the guided dataset & training studio.
 *
 * NOT part of the main app flow. Because whoever is running this tool may
 * not know ISL, it never fabricates what a sign should look like: it only
 * helps record, quality-check, balance, and test real samples of
 * someone(s) actually performing each sign, and links out to a real
 * ISLRTC reference instead of inventing gesture instructions.
 *
 * Layout follows the SIGN → REFERENCE → CAMERA → CAPTURE → SAMPLE QUALITY
 * → DATASET PROGRESS → LIVE TEST pipeline.
 */
export function VisionLab() {
  const camera = useCamera()
  const [samples, setSamples] = useState<LabeledSample[]>([])
  const [showAllSigns, setShowAllSigns] = useState(false)
  const [captureLabel, setCaptureLabel] = useState(supportedVocabulary[0]?.sign ?? '')
  const [captureMessage, setCaptureMessage] = useState<string | null>(null)
  const [quality, setQuality] = useState<QualityMessage | null>(null)
  const [isCapturing, setIsCapturing] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [evalCounts, setEvalCounts] = useState<Record<EvalVerdict, number>>({
    correct: 0,
    incorrect: 0,
    uncertain: 0,
  })
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const photoInputRef = useRef<HTMLInputElement | null>(null)
  const lastFeaturesBySign = useRef<Map<string, FeatureVector>>(new Map())
  const captureTimerRef = useRef<number | null>(null)

  const classifier = useMemo(() => new SignClassifier(samples), [samples])
  const recognizer = useMemo(
    () => new MediaPipeSignRecognizer(camera.videoRef, classifier),
    [camera.videoRef, classifier],
  )
  const { status, current, sequence, error, start, stop, clear } = useSignRecognizer(recognizer)

  const visibleVocab = showAllSigns ? supportedVocabulary : supportedVocabulary.filter((v) => v.priority)
  const currentEntry = supportedVocabulary.find((v) => v.sign === captureLabel)

  const sampleCountsBySign = useMemo(() => {
    const counts = new Map<string, number>()
    for (const s of samples) counts.set(s.sign, (counts.get(s.sign) ?? 0) + 1)
    return counts
  }, [samples])

  // --- Capture (single-shot, used for both manual clicks and the continuous loop) ---
  const captureOnce = async (label: string) => {
    if (!camera.videoRef.current || camera.state !== 'active') {
      setCaptureMessage('Start the camera first.')
      return
    }
    try {
      const previous = lastFeaturesBySign.current.get(label)
      const outcome = await captureSampleWithQuality(camera.videoRef.current, label, previous)
      if (outcome.status === 'no_hand') {
        setQuality({ ok: false, text: '⚠ No hand detected — hold it clearly in frame.' })
        return
      }
      if (outcome.status === 'rejected') {
        setQuality({ ok: false, text: `⚠ ${outcome.reason}` })
        return
      }
      if (outcome.status === 'duplicate') {
        setQuality({ ok: false, text: '⚠ Too similar to the last sample — shift angle/distance slightly.' })
        return
      }
      lastFeaturesBySign.current.set(label, outcome.sample.features)
      setSamples((prev) => [...prev, outcome.sample])
      setQuality({ ok: true, text: '✓ Good sample' })
      setCaptureMessage(null)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      setCaptureMessage(`Recognition engine error: ${message}. Try reloading the page.`)
    }
  }

  const startContinuousCapture = () => {
    if (camera.state !== 'active') {
      setCaptureMessage('Start the camera first.')
      return
    }
    setIsCapturing(true)
    setIsPaused(false)
  }
  const pauseContinuousCapture = () => setIsPaused((p) => !p)
  const stopContinuousCapture = () => {
    setIsCapturing(false)
    setIsPaused(false)
    if (captureTimerRef.current !== null) {
      window.clearInterval(captureTimerRef.current)
      captureTimerRef.current = null
    }
  }

  useEffect(() => {
    if (!isCapturing || isPaused) return
    captureTimerRef.current = window.setInterval(() => {
      void captureOnce(captureLabel)
    }, CAPTURE_GAP_MS)
    return () => {
      if (captureTimerRef.current !== null) {
        window.clearInterval(captureTimerRef.current)
        captureTimerRef.current = null
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCapturing, isPaused, captureLabel])

  // Stop continuous capture automatically if the camera goes away.
  useEffect(() => {
    if (camera.state !== 'active' && isCapturing) stopContinuousCapture()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera.state])

  const handleImport = async (file: File) => {
    try {
      const imported = await loadSamplesFromFile(file)
      if (samples.length > 0) backupSamples(samples)
      setSamples((prev) => [...prev, ...imported])
      setCaptureMessage(`Imported ${imported.length} samples${samples.length > 0 ? ' (backup of the previous set was downloaded first).' : '.'}`)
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
      skipped.length > 0 ? ` (${skipped.length} skipped \u2014 no usable hand frame: ${skipped.join(', ')})` : ''
    setCaptureMessage(`Added ${imported.length} sample(s) from photos for "${captureLabel}".${skippedNote}`)
  }

  const handleBalance = () => {
    if (samples.length === 0) return
    if (!window.confirm('This backs up the current set, then removes near-duplicates and caps each sign at the target sample count. Continue?')) {
      return
    }
    backupSamples(samples)
    const result = balanceDataset(samples, TARGET_SAMPLES + 5)
    setSamples(result.balanced)
    const cappedNote =
      result.cappedFrom.size > 0
        ? ` Capped: ${[...result.cappedFrom.entries()].map(([s, n]) => `${s} (${n}→${TARGET_SAMPLES + 5})`).join(', ')}.`
        : ''
    setCaptureMessage(
      `Balanced dataset: removed ${result.removedDuplicates} near-duplicate sample(s).${cappedNote}`,
    )
  }

  const handleClear = () => {
    if (samples.length === 0) return
    if (!window.confirm('Clear all samples currently loaded in the studio? A backup will download first.')) return
    backupSamples(samples)
    setSamples([])
    lastFeaturesBySign.current.clear()
    setCaptureMessage('Cleared. A backup of the previous set was downloaded.')
  }

  const recordEval = (verdict: EvalVerdict) => setEvalCounts((prev) => ({ ...prev, [verdict]: prev[verdict] + 1 }))
  const resetEval = () => setEvalCounts({ correct: 0, incorrect: 0, uncertain: 0 })

  const totalTrainedSigns = classifier.labeledSigns.length
  const priorityDone = supportedVocabulary
    .filter((v) => v.priority)
    .filter((v) => (sampleCountsBySign.get(v.sign) ?? 0) >= TARGET_SAMPLES).length

  return (
    <div className="mx-auto max-w-6xl px-6 py-16">
      <Badge tone="amber">Internal dev tool — not linked from the main app</Badge>
      <h1 className="mt-4 font-display text-3xl font-semibold text-ink">Vision Lab — Training Studio</h1>
      <p className="mt-2 max-w-3xl text-sm text-ink-soft">
        A guided pipeline for recording real, labelled ISL samples, checking their quality,
        balancing the dataset, and testing recognition — without ever guessing what a sign
        should look like. There is no built-in gesture database; everything here comes from
        real recordings of someone actually performing each sign, ideally checked against{' '}
        <a href={ISL_REFERENCE_URL} target="_blank" rel="noreferrer" className="underline">
          {ISL_REFERENCE_LABEL}
        </a>
        .
      </p>
      <p className="mt-2 text-xs text-ink-soft">
        Priority signs at target ({TARGET_SAMPLES}+ samples): {priorityDone} / {supportedVocabulary.filter((v) => v.priority).length} &middot; Trained signs overall: {totalTrainedSigns}
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <div className="flex flex-col gap-4">
          {/* SIGN + REFERENCE */}
          <div className="rounded-xl border border-line bg-white p-4">
            <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">1. Sign</p>
            <div className="mt-3 flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-ink-soft">
                <input type="checkbox" checked={showAllSigns} onChange={(e) => setShowAllSigns(e.target.checked)} />
                Show full vocabulary (not just the 8 priority signs)
              </label>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {visibleVocab.map((entry) => {
                const count = sampleCountsBySign.get(entry.sign) ?? 0
                const done = count >= TARGET_SAMPLES
                const selected = entry.sign === captureLabel
                return (
                  <button
                    key={entry.sign}
                    onClick={() => setCaptureLabel(entry.sign)}
                    className={`rounded-lg border px-2 py-2 text-left text-xs transition-colors ${
                      selected ? 'border-ink bg-ink text-paper' : 'border-line bg-white text-ink hover:border-ink/50'
                    }`}
                  >
                    <div className="font-semibold">{entry.sign}</div>
                    <div className={selected ? 'text-paper/70' : 'text-ink-soft'}>
                      {count}/{TARGET_SAMPLES} {done ? '✓' : ''}
                    </div>
                  </button>
                )
              })}
            </div>

            {/* REFERENCE */}
            <div className="mt-4 rounded-lg bg-paper-dim p-3 text-xs text-ink-soft">
              <p className="font-mono uppercase tracking-wide text-ink">Reference</p>
              <p className="mt-1">
                <strong>{captureLabel}</strong> ({currentEntry?.gloss}). This tool doesn't invent how a sign
                should look — check it against a verified source before recording, e.g.{' '}
                <a href={ISL_REFERENCE_URL} target="_blank" rel="noreferrer" className="underline">
                  {ISL_REFERENCE_LABEL}
                </a>
                . Training status: {sampleCountsBySign.get(captureLabel) ?? 0}/{TARGET_SAMPLES} samples,
                quality{' '}
                {(sampleCountsBySign.get(captureLabel) ?? 0) >= TARGET_SAMPLES
                  ? 'Good'
                  : (sampleCountsBySign.get(captureLabel) ?? 0) > 0
                    ? 'Needs improvement'
                    : 'Not started'}
                .
              </p>
            </div>
          </div>

          {/* CAMERA */}
          <CameraPreview
            videoRef={camera.videoRef}
            state={camera.state}
            onStart={camera.start}
            onStop={() => {
              stop()
              stopContinuousCapture()
              camera.stop()
            }}
          />

          {/* CAPTURE + SAMPLE QUALITY */}
          <div className="rounded-xl border border-line bg-white p-4">
            <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">2. Capture</p>
            <p className="mt-1 text-xs text-ink-soft">
              Perform the reference sign naturally in front of the camera. Vary distance and
              angle slightly between samples — don't distort the sign itself.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {!isCapturing ? (
                <Button variant="primary" onClick={startContinuousCapture} disabled={camera.state !== 'active'}>
                  Start Capture
                </Button>
              ) : (
                <>
                  <Button variant="secondary" onClick={pauseContinuousCapture}>
                    {isPaused ? 'Resume' : 'Pause'}
                  </Button>
                  <Button variant="ghost" onClick={stopContinuousCapture}>
                    Stop
                  </Button>
                </>
              )}
              <Button variant="ghost" onClick={() => void captureOnce(captureLabel)} disabled={camera.state !== 'active' || isCapturing}>
                Capture single sample
              </Button>
            </div>
            {isCapturing && (
              <p className="mt-2 text-xs text-ink-soft">
                {isPaused ? 'Paused.' : `Auto-capturing "${captureLabel}" every ${CAPTURE_GAP_MS}ms — poor frames and near-duplicates are skipped automatically.`}
              </p>
            )}

            {/* SAMPLE QUALITY */}
            {quality && (
              <p className={`mt-3 text-sm ${quality.ok ? 'text-signal-teal' : 'text-signal-amber'}`}>{quality.text}</p>
            )}
            {captureMessage && <p className="mt-2 text-xs text-ink-soft">{captureMessage}</p>}

            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="ghost" onClick={() => downloadSamples(samples)} disabled={samples.length === 0}>
                Export raw ({samples.length})
              </Button>
              <Button variant="ghost" onClick={() => downloadProductionDataset(samples)} disabled={samples.length === 0}>
                Export as signSamples.json
              </Button>
              <Button variant="ghost" onClick={handleBalance} disabled={samples.length === 0}>
                Balance dataset
              </Button>
              <Button variant="ghost" onClick={() => backupSamples(samples)} disabled={samples.length === 0}>
                Download backup
              </Button>
              <Button variant="ghost" onClick={() => fileInputRef.current?.click()}>
                Import samples (.json)
              </Button>
              <Button variant="ghost" onClick={() => photoInputRef.current?.click()}>
                Import from photos
              </Button>
              <Button variant="ghost" onClick={handleClear} disabled={samples.length === 0}>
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
            <p className="mt-2 text-[11px] text-ink-soft">
              "Export as signSamples.json" writes the exact <code>{'{ "samples": [...] }'}</code> shape the
              production recognizer reads — replace <code>src/data/signSamples.json</code> with it once
              you're happy with the set. "Balance dataset" and "Clear" always download a timestamped backup
              first (Phase 12 safety net) so nothing here is destructive without a way back.
            </p>
          </div>

          {/* DATASET PROGRESS */}
          <div className="rounded-xl border border-line bg-white p-4">
            <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">3. Dataset progress</p>
            <div className="mt-3 flex flex-col gap-1.5">
              {supportedVocabulary
                .filter((v) => showAllSigns || v.priority)
                .map((entry) => {
                  const count = sampleCountsBySign.get(entry.sign) ?? 0
                  const pct = Math.min(100, Math.round((count / TARGET_SAMPLES) * 100))
                  return (
                    <div key={entry.sign} className="flex items-center gap-2 text-xs">
                      <span className="w-28 shrink-0 font-mono">{entry.sign}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-paper-dim">
                        <span
                          className={`block h-full ${count >= TARGET_SAMPLES ? 'bg-signal-teal' : 'bg-signal-amber'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="w-16 text-right text-ink-soft">
                        {count}/{TARGET_SAMPLES} {count >= TARGET_SAMPLES ? '✓' : ''}
                      </span>
                    </div>
                  )
                })}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          {/* LIVE TEST */}
          <div className="rounded-xl border border-line bg-white p-4">
            <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">4. Live recognition test</p>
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
              <>
                <p className="mt-1 text-sm text-ink-soft">
                  Predicted: <strong>{current.sign}</strong> &middot; Confidence:{' '}
                  {current.confidence > 0.8 ? 'High' : current.confidence > 0.6 ? 'Medium' : 'Low'} (
                  {Math.round(current.confidence * 100)}%) &middot; Stable: ✓
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs text-ink-soft">Was this correct?</span>
                  <Button variant="ghost" onClick={() => recordEval('correct')}>
                    ✓ Correct
                  </Button>
                  <Button variant="ghost" onClick={() => recordEval('incorrect')}>
                    ✗ Incorrect
                  </Button>
                  <Button variant="ghost" onClick={() => recordEval('uncertain')}>
                    ○ Uncertain
                  </Button>
                </div>
              </>
            )}
            <p className="mt-3 text-xs text-ink-soft">
              Session evaluation (self-reported, never fed back into the dataset automatically):
              {' '}
              {evalCounts.correct} correct / {evalCounts.incorrect} incorrect / {evalCounts.uncertain} uncertain
              {(evalCounts.correct || evalCounts.incorrect || evalCounts.uncertain) > 0 && (
                <button onClick={resetEval} className="ml-2 underline">
                  reset
                </button>
              )}
            </p>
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
