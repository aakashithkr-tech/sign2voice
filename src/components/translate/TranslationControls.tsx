import { Volume2, VolumeX, Trash2, ShieldCheck } from 'lucide-react'
import { Button } from '../ui/Button'

type TranslationControlsProps = {
  hasSentence: boolean
  onClear: () => void
  onSpeak: () => void
  onStopSpeaking: () => void
  isSpeaking: boolean
  speechUnsupported: boolean
  onCreateVerification: () => void
  isVerifying: boolean
  verificationDone: boolean
}

/**
 * Speak/Stop are wired to the real browser SpeechSynthesis API (Phase 4).
 * Create Verification is wired to the real backend + smart contract as of
 * Phase 10 (see src/services/api/verification.ts) — no fabricated
 * transactions. It's disabled once verificationDone is true for the
 * current sequence to avoid creating duplicate on-chain records; Clear
 * resets that.
 */
export function TranslationControls({
  hasSentence,
  onClear,
  onSpeak,
  onStopSpeaking,
  isSpeaking,
  speechUnsupported,
  onCreateVerification,
  isVerifying,
  verificationDone,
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
        onClick={onCreateVerification}
        disabled={!hasSentence || isVerifying || verificationDone}
        className="ml-auto"
      >
        <ShieldCheck className="h-4 w-4" strokeWidth={2} />
        {verificationDone ? 'Verified' : isVerifying ? 'Verifying\u2026' : 'Create Verification'}
      </Button>
    </div>
  )
}
