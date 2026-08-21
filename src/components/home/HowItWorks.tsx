import { Badge } from '../ui/Badge'
import { PipelineFlow } from './PipelineFlow'

const stages = [
  { label: 'Sign', description: 'Perform a supported ISL gesture in front of your camera.' },
  {
    label: 'Understand',
    description: 'Hand landmarks are detected and matched against the trained sign set.',
  },
  {
    label: 'Translate',
    description: 'Recognized signs are assembled into a natural sentence.',
  },
  { label: 'Speak', description: "The sentence is read aloud through your device's voice." },
  {
    label: 'Verify',
    description: 'A privacy-conscious hash of the session can be recorded on-chain, on request.',
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t border-line bg-white">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <div className="max-w-xl">
          <Badge tone="teal">How it works</Badge>
          <h2 className="mt-4 font-display text-3xl font-semibold text-ink sm:text-4xl">
            From gesture to voice, in five steps.
          </h2>
        </div>
        <div className="mt-14">
          <PipelineFlow stages={stages} />
        </div>
      </div>
    </section>
  )
}
