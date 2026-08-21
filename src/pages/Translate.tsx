import { PageHeader } from '../components/layout/PageHeader'
import { EmptyState } from '../components/ui/EmptyState'
import { Button } from '../components/ui/Button'

export function Translate() {
  return (
    <div>
      <PageHeader
        eyebrow="Translate"
        title="Camera-based ISL translation"
        description="Sign in front of your camera and Sign2Voice will recognize supported gestures, build a sentence, and speak it aloud."
      />
      <div className="mx-auto max-w-6xl px-6 pb-20">
        <EmptyState
          title="Translator is being built"
          message="Camera preview, sign recognition, and sentence generation land in an upcoming phase. This route is wired up and ready."
          action={
            <Button variant="secondary" disabled>
              Start camera
            </Button>
          }
        />
      </div>
    </div>
  )
}
