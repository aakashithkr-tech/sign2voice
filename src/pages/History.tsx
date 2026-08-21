import { PageHeader } from '../components/layout/PageHeader'
import { EmptyState } from '../components/ui/EmptyState'

export function History() {
  return (
    <div>
      <PageHeader
        eyebrow="History"
        title="Your past sessions"
        description="Every translated session appears here with its recognized phrase, generated sentence, and verification status."
      />
      <div className="mx-auto max-w-6xl px-6 pb-20">
        <EmptyState
          title="No sessions yet"
          message="Once you translate a sign sequence, it will show up here alongside its verification status."
        />
      </div>
    </div>
  )
}
