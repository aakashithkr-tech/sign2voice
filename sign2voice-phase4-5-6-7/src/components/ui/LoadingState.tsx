import { SignalMark } from './SignalMark'

type LoadingStateProps = {
  label?: string
  className?: string
}

export function LoadingState({ label = 'Loading', className = '' }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-4 py-16 text-center ${className}`}
    >
      <SignalMark className="h-10 w-10" animated />
      <p className="font-mono text-sm text-ink-soft">{label}&hellip;</p>
    </div>
  )
}
