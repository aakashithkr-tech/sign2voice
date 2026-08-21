import { useMemo } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { CameraPreview } from '../components/translate/CameraPreview'
import { RecognitionStatus } from '../components/translate/RecognitionStatus'
import { DetectedSign } from '../components/translate/DetectedSign'
import { SignSequence } from '../components/translate/SignSequence'
import { TranslationResult } from '../components/translate/TranslationResult'
import { TranslationControls } from '../components/translate/TranslationControls'
import { useCamera } from '../hooks/useCamera'
import { useSignRecognizer } from '../hooks/useSignRecognizer'
import { useTextToSpeech } from '../hooks/useTextToSpeech'
import { MockSignRecognizer } from '../lib/recognizer/mockRecognizer'
import { buildSentence } from '../lib/sentence/buildSentence'

export function Translate() {
  const camera = useCamera()
  const recognizer = useMemo(() => new MockSignRecognizer(), [])
  const { status, current, sequence, start, stop, clear } = useSignRecognizer(recognizer)
  const speech = useTextToSpeech()

  const handleStartCamera = async () => {
    await camera.start()
    start()
  }

  const handleStopCamera = () => {
    camera.stop()
    stop()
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
        <p className="mb-6 max-w-2xl text-sm text-ink-soft">
          Recognition below is running on mock data while the ISL computer-vision pipeline is
          built in a later phase — the camera feed itself is live and nothing is recorded.
        </p>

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
            <DetectedSign status={status} current={current} />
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
              onClear={() => {
                speech.stop()
                clear()
              }}
              onSpeak={() => speech.speak(sentence)}
              onStopSpeaking={speech.stop}
              isSpeaking={speech.state === 'speaking'}
              speechUnsupported={speech.state === 'unsupported'}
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
          </div>
        </div>
      </div>
    </div>
  )
}
