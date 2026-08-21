import { Badge } from '../ui/Badge'
import { supportedVocabulary } from '../../data/vocabulary'

export function SupportedVocabulary() {
  return (
    <section className="border-t border-line bg-paper-dim/60">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <Badge tone="amber">Prototype scope</Badge>
        <h2 className="mt-4 max-w-2xl font-display text-3xl font-semibold text-ink sm:text-4xl">
          A limited vocabulary, on purpose.
        </h2>
        <p className="mt-4 max-w-2xl text-base text-ink-soft">
          This build recognizes a small set of ISL signs — enough to prove the full pipeline
          works end-to-end, from camera to spoken sentence. It is not a complete ISL
          translator, and it doesn&apos;t claim perfect accuracy. The vocabulary is designed
          to grow from here.
        </p>
        <div className="mt-8 flex flex-wrap gap-2.5">
          {supportedVocabulary.map((entry, i) => (
            <Badge key={entry.sign} tone={i % 2 === 0 ? 'teal' : 'amber'}>
              {entry.sign}
            </Badge>
          ))}
        </div>
      </div>
    </section>
  )
}
