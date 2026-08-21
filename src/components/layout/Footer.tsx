import { SignalMark } from '../ui/SignalMark'

export function Footer() {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <SignalMark className="h-5 w-5 opacity-70" />
          <span className="font-mono text-xs text-ink-soft">
            Sign2Voice &mdash; Let Every Sign Be Heard.
          </span>
        </div>
        <p className="max-w-md text-xs text-ink-soft sm:text-right">
          Hackathon prototype supporting a limited Indian Sign Language vocabulary.
          Built to demonstrate a path toward broader ISL accessibility, not a complete
          translator.
        </p>
      </div>
    </footer>
  )
}
