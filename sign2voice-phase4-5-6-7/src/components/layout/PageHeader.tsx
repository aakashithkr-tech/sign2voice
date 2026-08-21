import type { ReactNode } from 'react'
import { Badge } from '../ui/Badge'

type PageHeaderProps = {
  eyebrow: string
  title: string
  description: string
  children?: ReactNode
}

export function PageHeader({ eyebrow, title, description, children }: PageHeaderProps) {
  return (
    <div className="mx-auto max-w-6xl px-6 pt-14 pb-8">
      <Badge tone="teal">{eyebrow}</Badge>
      <h1 className="mt-4 font-display text-3xl font-semibold text-ink sm:text-4xl">
        {title}
      </h1>
      <p className="mt-3 max-w-2xl text-base text-ink-soft">{description}</p>
      {children}
    </div>
  )
}
