import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'
import { SignalMark } from '../ui/SignalMark'

export function FinalCTA() {
  return (
    <section className="border-t border-line bg-ink">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 px-6 py-20 text-center">
        <SignalMark className="h-10 w-10" animated />
        <h2 className="max-w-xl font-display text-3xl font-semibold text-paper sm:text-4xl">
          Try the supported signs. Hear them spoken back.
        </h2>
        <p className="max-w-lg text-base text-paper/70">
          Sign2Voice is a hackathon prototype — a working demonstration of what camera-to-voice
          ISL translation could look like.
        </p>
        <Link to="/translate">
          <Button
            variant="primary"
            style={{ backgroundColor: 'var(--color-signal-amber)', color: 'var(--color-ink)' }}
          >
            Start Signing
          </Button>
        </Link>
      </div>
    </section>
  )
}
