export const DEMO_SEQUENCE = ['I / ME', 'NEED', 'WATER']

type DemoStepHandler = (sign: string, index: number) => void

export function scheduleDemoSequence(onStep: DemoStepHandler): () => void {
  const timers = DEMO_SEQUENCE.map((sign, index) =>
    window.setTimeout(() => onStep(sign, index), (index + 1) * 700),
  )

  return () => timers.forEach((timer) => window.clearTimeout(timer))
}
