import { Volume2, VolumeX, Trash2, ShieldCheck } from 'lucide-react'
import { Button } from '../ui/Button'

type TranslationControlsProps = {
  hasSentence: boolean
  onClear: () => void
  onSpeak: () => void
  onStopSpeaking: () => void
  isSpeaking: boolean
  speechUnsupported: boolean
}

/**
 * Speak/Stop are wired to the real browser SpeechSynthesis API as of
 * Phase 4 (see useTextToSpeech). Create Verification wires up to the
 * backend + smart contract in Phases 9–10, so it stays disabled here.
 */
export function TranslationControls({
  hasSentence,
  onClear,
  onSpeak,
  onStopSpeaking,
  isSpeaking,
  speechUnsupported,
}: TranslationControlsProps) {
  return (
    <div className="flex flex-wrap gap-3">
      <Button
        variant="secondary"
        onClick={onSpeak}
        disabled={!hasSentence || speechUnsupported}
        title={speechUnsupported ? 'Speech synthesis is not supported in this browser' : undefined}
      >
        <Volume2 className="h-4 w-4" strokeWidth={2} />
        Speak
      </Button>
      <Button variant="ghost" onClick={onStopSpeaking} disabled={!isSpeaking}>
        <VolumeX className="h-4 w-4" strokeWidth={2} />
        Stop
      </Button>
      <Button variant="ghost" onClick={onClear} disabled={!hasSentence}>
        <Trash2 className="h-4 w-4" strokeWidth={2} />
        Clear
      </Button>
      <Button
        variant="secondary"
        disabled
        title="Enabled once the backend + blockchain verification are connected"
        className="ml-auto"
      >
        <ShieldCheck className="h-4 w-4" strokeWidth={2} />
        Create Verification
      </Button>
    </div>
  )
}
