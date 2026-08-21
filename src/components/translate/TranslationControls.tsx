import { Volume2, VolumeX, Trash2, ShieldCheck } from 'lucide-react'
import { Button } from '../ui/Button'

type TranslationControlsProps = {
  hasSentence: boolean
  onClear: () => void
}

/**
 * Speak/Stop wire up to real Web Speech API in Phase 4. Create Verification
 * wires up to the backend + smart contract in Phases 9–10. Both are
 * disabled here since those services don't exist yet — Clear is the only
 * control that's functional in Phase 3, since it's pure client-side state.
 */
export function TranslationControls({ hasSentence, onClear }: TranslationControlsProps) {
  return (
    <div className="flex flex-wrap gap-3">
      <Button variant="secondary" disabled title="Enabled in Phase 4 (text-to-speech)">
        <Volume2 className="h-4 w-4" strokeWidth={2} />
        Speak
      </Button>
      <Button variant="ghost" disabled title="Enabled in Phase 4 (text-to-speech)">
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
