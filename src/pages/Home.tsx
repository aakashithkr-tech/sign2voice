import { Link } from 'react-router-dom'
import { SignalMark } from '../components/ui/SignalMark'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'

export function Home() {
  return (
    <section className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-6 py-24 text-center">
      <SignalMark className="h-14 w-14" animated />
      <Badge tone="amber">Hackathon prototype</Badge>
      <h1 className="max-w-2xl font-display text-4xl font-semibold tracking-tight text-ink sm:text-5xl">
        Let Every Sign Be Heard.
      </h1>
      <p className="max-w-xl text-base text-ink-soft sm:text-lg">
        Sign2Voice is an AI-powered Indian Sign Language accessibility platform, translating
        a supported set of ISL gestures into text and speech.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link to="/translate">
          <Button variant="primary">Start Signing</Button>
        </Link>
        <Link to="/verify">
          <Button variant="secondary">How It Works</Button>
        </Link>
      </div>
      <p className="pt-6 font-mono text-xs text-ink-soft">
        The full landing page — how it works, supported vocabulary, and social impact — is
        arriving in the next build.
      </p>
    </section>
  )
}
