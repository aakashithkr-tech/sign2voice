import type { ReactNode } from 'react'
import { SignalMark } from './SignalMark'

type EmptyStateProps = {
  title: string
  message?: string
  action?: ReactNode
  className?: string
}

export function EmptyState({ title, message, action, className = '' }: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-xl border border-dashed border-line bg-paper-dim/60 px-6 py-16 text-center ${className}`}
    >
      <SignalMark className="h-9 w-9 opacity-70" />
      <h3 className="font-display text-lg font-semibold text-ink">{title}</h3>
      {message && <p className="max-w-sm text-sm text-ink-soft">{message}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
