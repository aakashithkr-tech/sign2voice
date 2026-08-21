type Stage = {
  label: string
  description: string
}

type PipelineFlowProps = {
  stages: Stage[]
}

const dotColor = (i: number) =>
  i % 2 === 0 ? 'var(--color-signal-teal)' : 'var(--color-signal-amber)'

/**
 * Horizontal (desktop) / vertical (mobile) node-and-line flow, echoing the
 * hand-landmark dots in SignalMark. Used once, here, as the page's signature
 * moment — not repeated as generic decoration elsewhere.
 */
export function PipelineFlow({ stages }: PipelineFlowProps) {
  return (
    <div>
      <div className="hidden md:block">
        <div className="flex items-center px-1">
          {stages.map((stage, i) => (
            <div key={stage.label} className="flex flex-1 items-center last:flex-none">
              <span
                className="h-3 w-3 shrink-0 rounded-full ring-4 ring-paper"
                style={{ backgroundColor: dotColor(i) }}
                aria-hidden="true"
              />
              {i < stages.length - 1 && (
                <span className="mx-1 h-px flex-1 bg-line" aria-hidden="true" />
              )}
            </div>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-5 gap-4 px-1">
          {stages.map((stage) => (
            <div key={stage.label}>
              <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-ink">
                {stage.label}
              </p>
              <p className="mt-1.5 text-sm text-ink-soft">{stage.description}</p>
            </div>
          ))}
        </div>
      </div>

      <ol className="flex flex-col gap-6 md:hidden">
        {stages.map((stage, i) => (
          <li key={stage.label} className="flex gap-4">
            <div className="flex flex-col items-center">
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: dotColor(i) }}
                aria-hidden="true"
              />
              {i < stages.length - 1 && (
                <span className="mt-1 w-px flex-1 bg-line" aria-hidden="true" />
              )}
            </div>
            <div className="-mt-0.5 pb-1">
              <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-ink">
                {stage.label}
              </p>
              <p className="mt-1 text-sm text-ink-soft">{stage.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  )
}
