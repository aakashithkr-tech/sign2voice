import { Link } from 'react-router-dom'
import { Badge } from '../ui/Badge'
import { Button } from '../ui/Button'
import { SignalMark } from '../ui/SignalMark'

export function Hero() {
  return (
    <section className="relative">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-6 pb-20 pt-20 text-center sm:pt-28">
        <SignalMark className="h-12 w-12" animated />
        <Badge tone="amber">Hackathon prototype</Badge>
        <h1 className="max-w-3xl font-display text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-6xl">
          Let Every Sign Be Heard.
        </h1>
        <p className="max-w-2xl text-base text-ink-soft sm:text-lg">
          Sign2Voice uses AI to translate supported Indian Sign Language gestures into text
          and speech, helping bridge communication gaps between signers and non-signers.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link to="/translate">
            <Button variant="primary">Start Signing</Button>
          </Link>
          <a href="#how-it-works">
            <Button variant="secondary">How It Works</Button>
          </a>
        </div>
      </div>
    </section>
  )
}
