import type { ReactNode } from 'react'

type BadgeProps = {
  children: ReactNode
  tone?: 'amber' | 'teal' | 'neutral' | 'danger'
}

const tones: Record<string, string> = {
  amber: 'bg-signal-amber-dim text-ink border-signal-amber/40',
  teal: 'bg-signal-teal-dim text-ink border-signal-teal/40',
  neutral: 'bg-paper-dim text-ink-soft border-line',
  danger: 'bg-danger/10 text-danger border-danger/30',
}

export function Badge({ children, tone = 'neutral' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-xs tracking-wide ${tones[tone]}`}
    >
      {children}
    </span>
  )
}
