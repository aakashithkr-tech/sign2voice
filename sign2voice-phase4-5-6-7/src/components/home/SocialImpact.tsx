import { Badge } from '../ui/Badge'
import { SignalMark } from '../ui/SignalMark'

export function SocialImpact() {
  return (
    <section className="border-t border-line bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-[1fr_1.2fr] md:items-center">
        <div className="flex justify-center md:justify-start">
          <SignalMark className="h-24 w-24 opacity-80" />
        </div>
        <div>
          <Badge tone="teal">Social impact</Badge>
          <h2 className="mt-4 font-display text-3xl font-semibold text-ink sm:text-4xl">
            Communication shouldn&apos;t depend on who happens to sign.
          </h2>
          <p className="mt-4 text-base text-ink-soft">
            Indian Sign Language has its own grammar and vocabulary, distinct from spoken and
            written Indian languages. Most people outside the Deaf and hard-of-hearing
            community don&apos;t know it, which can turn everyday interactions — at a clinic,
            a counter, a classroom — into moments that need an interpreter who may not be
            available.
          </p>
          <p className="mt-4 text-base text-ink-soft">
            Sign2Voice doesn&apos;t replace human interpreters or claim to translate ISL
            completely. It&apos;s a starting point: a prototype that shows a supported set of
            signs reaching a non-signer as spoken words, in the moment they&apos;re needed.
          </p>
        </div>
      </div>
    </section>
  )
}
