import { useMemo, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { CameraPreview } from '../components/translate/CameraPreview'
import { RecognitionStatus } from '../components/translate/RecognitionStatus'
import { DetectedSign } from '../components/translate/DetectedSign'
import { SignSequence } from '../components/translate/SignSequence'
import { TranslationResult } from '../components/translate/TranslationResult'
import { TranslationControls } from '../components/translate/TranslationControls'
import { VerificationPanel } from '../components/translate/VerificationPanel'
import { ErrorState } from '../components/ui/ErrorState'
import { useCamera } from '../hooks/useCamera'
import { useSignRecognizer } from '../hooks/useSignRecognizer'
import { useTextToSpeech } from '../hooks/useTextToSpeech'
import { SignClassifier, type LabeledSample } from '../lib/vision/classifier'
import { MediaPipeSignRecognizer } from '../lib/vision/mediaPipeRecognizer'
import { buildSentence } from '../lib/sentence/buildSentence'
import { createVerification, ApiError, type VerificationResponse } from '../services/api'
import { saveSession, updateSessionStatus } from '../lib/history/sessionHistory'
import trainedSamples from '../data/signSamples.json'

type VerificationState = {
  status: 'idle' | 'creating' | 'success' | 'error'
  result: VerificationResponse | null
  errorMessage: string | null
}

const IDLE_VERIFICATION: VerificationState = { status: 'idle', result: null, errorMessage: null }

export function Translate() {
  const camera = useCamera()

  // Real recognizer as of Phase 10: MediaPipe hand landmarks -> feature
  // extraction -> k-NN classifier (Phase 5), fed by whatever samples are
  // currently checked in at src/data/signSamples.json. It ships empty —
  // record real samples via the /dev/vision tool and export them there to
  // get actual recognition working. We never fabricate detections when
  // it's empty; recognition simply doesn't start (see hasTrainedSamples).
  const classifier = useMemo(() => new SignClassifier(trainedSamples as LabeledSample[]), [])
  const hasTrainedSamples = classifier.sampleCount > 0
  const recognizer = useMemo(
    () => new MediaPipeSignRecognizer(camera.videoRef, classifier),
    [camera.videoRef, classifier],
  )
  const { status, current, sequence, error: recognitionError, unsupportedGesture, start, stop, clear } =
    useSignRecognizer(recognizer)
  const speech = useTextToSpeech()

  const [verification, setVerification] = useState<VerificationState>(IDLE_VERIFICATION)

  const handleStartCamera = async () => {
    await camera.start()
    if (hasTrainedSamples) start()
  }

  const handleStopCamera = () => {
    camera.stop()
    stop()
  }

  const handleClear = () => {
    speech.stop()
    clear()
    setVerification(IDLE_VERIFICATION)
  }

  const handleCreateVerification = async () => {
    setVerification({ status: 'creating', result: null, errorMessage: null })
    const sessionId = crypto.randomUUID()
    const recognizedPhrase = sequence.map((s) => s.sign)

    // Log the session locally as soon as verification starts, so it shows
    // up in /history even if the chain call fails — see
    // src/lib/history/sessionHistory.ts for why this lives client-side
    // rather than being fetched from the backend.
    saveSession({
      sessionId,
      createdAt: new Date().toISOString(),
      recognizedPhrase,
      sentence,
      verificationStatus: 'pending',
    })

    try {
      const result = await createVerification(sessionId, 'TRANSLATION_SESSION')
      setVerification({ status: 'success', result, errorMessage: null })
      updateSessionStatus(sessionId, {
        verificationStatus: 'verified',
        recordHash: result.recordHash,
        transactionHash: result.transactionHash,
        network: result.network,
      })
    } catch (error) {
      const message =
        error instanceof ApiError
          ? error.message
          : "We couldn't create the verification record right now. Your translation is still available."
      setVerification({ status: 'error', result: null, errorMessage: message })
      updateSessionStatus(sessionId, { verificationStatus: 'failed' })
    }
  }

  const sentence = buildSentence(sequence.map((s) => s.sign))

  return (
    <div>
      <PageHeader
        eyebrow="Translate"
        title="Camera-based ISL translation"
        description="Sign in front of your camera and Sign2Voice will recognize supported gestures, build a sentence, and speak it aloud."
      />

      <div className="mx-auto max-w-6xl px-6 pb-20">
        {hasTrainedSamples ? (
          <p className="mb-6 max-w-2xl text-sm text-ink-soft">
            Recognition runs fully on-device: MediaPipe hand landmarks feed a classifier trained
            on {classifier.sampleCount} recorded samples across {classifier.labeledSigns.length}{' '}
            supported signs. Nothing from the camera is recorded or sent anywhere.
          </p>
        ) : (
          <p className="mb-6 max-w-2xl text-sm text-ink-soft">
            The real recognition pipeline (MediaPipe + classifier) is live, but no signs have
            been trained yet — camera preview works below, but recognition won&apos;t start
            until sample data exists. Record some at{' '}
            <code className="rounded bg-paper-dim px-1 py-0.5 font-mono text-xs">/dev/vision</code>
            , export, and save as{' '}
            <code className="rounded bg-paper-dim px-1 py-0.5 font-mono text-xs">
              src/data/signSamples.json
            </code>
            .
          </p>
        )}

        <div className="grid gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-4">
            <CameraPreview
              videoRef={camera.videoRef}
              state={camera.state}
              onStart={handleStartCamera}
              onStop={handleStopCamera}
            />
            <div className="flex items-center justify-between">
              <RecognitionStatus status={status} />
            </div>
            {status === 'error' ? (
              <ErrorState
                title="Sign recognition stopped"
                message={
                  recognitionError ??
                  "Something interrupted sign recognition. Your camera is still on — try starting recognition again."
                }
                action={
                  <button
                    type="button"
                    onClick={start}
                    className="text-sm font-medium text-signal-teal hover:underline"
                  >
                    Try again
                  </button>
                }
              />
            ) : (
              <DetectedSign status={status} current={current} unsupportedGesture={unsupportedGesture} />
            )}
          </div>

          <div className="flex flex-col gap-6">
            <div>
              <p className="mb-3 font-mono text-xs uppercase tracking-wide text-ink-soft">
                Sign sequence
              </p>
              <SignSequence sequence={sequence} />
            </div>

            <TranslationResult sentence={sentence} />

            <TranslationControls
              hasSentence={sequence.length > 0}
              onClear={handleClear}
              onSpeak={() => speech.speak(sentence)}
              onStopSpeaking={speech.stop}
              isSpeaking={speech.state === 'speaking'}
              speechUnsupported={speech.state === 'unsupported'}
              onCreateVerification={handleCreateVerification}
              isVerifying={verification.status === 'creating'}
              verificationDone={verification.status === 'success'}
            />

            {speech.state === 'unsupported' && (
              <p className="text-sm text-ink-soft">
                Speech playback isn't supported in this browser. Try a recent version of Chrome,
                Edge, or Safari.
              </p>
            )}
            {speech.state === 'error' && (
              <p className="text-sm text-ink-soft">
                We couldn't play speech for that sentence. You can still read the translation
                above.
              </p>
            )}

            <VerificationPanel
              state={verification.status}
              result={verification.result}
              errorMessage={verification.errorMessage}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
