import { Accessibility, Radio, MessageSquareText, ShieldCheck } from 'lucide-react'
import { Badge } from '../ui/Badge'

const reasons = [
  {
    icon: Accessibility,
    title: 'Accessibility',
    description:
      "Built to lower the barrier between ISL users and people who don't sign, without requiring either side to learn something new.",
  },
  {
    icon: Radio,
    title: 'Real-time communication',
    description:
      'Signs are recognized and turned into a sentence as the conversation happens, not after the fact.',
  },
  {
    icon: MessageSquareText,
    title: 'Text and speech',
    description:
      'Every translation is available as both readable text and spoken audio, so it fits more situations.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy-conscious verification',
    description:
      'Session records can be verified as authentic without ever putting camera footage or personal data on-chain.',
  },
]

export function WhySign2Voice() {
  return (
    <section className="border-t border-line bg-paper-dim/60">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <Badge tone="amber">Why Sign2Voice</Badge>
        <h2 className="mt-4 max-w-xl font-display text-3xl font-semibold text-ink sm:text-4xl">
          Designed around the conversation, not the technology.
        </h2>
        <div className="mt-12 grid gap-6 sm:grid-cols-2">
          {reasons.map(({ icon: Icon, title, description }) => (
            <div key={title} className="rounded-xl border border-line bg-white p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-signal-teal-dim">
                <Icon className="h-5 w-5 text-signal-teal" strokeWidth={2} />
              </div>
              <h3 className="mt-4 font-display text-lg font-semibold text-ink">{title}</h3>
              <p className="mt-2 text-sm text-ink-soft">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
