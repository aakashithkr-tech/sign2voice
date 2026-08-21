type TranslationResultProps = {
  sentence: string
}

export function TranslationResult({ sentence }: TranslationResultProps) {
  return (
    <div className="rounded-xl border border-line bg-white p-6">
      <p className="font-mono text-xs uppercase tracking-wide text-ink-soft">Generated sentence</p>
      {sentence ? (
        <p className="mt-2 font-display text-2xl font-semibold text-ink">{sentence}</p>
      ) : (
        <p className="mt-2 text-sm text-ink-soft">
          Your translated sentence will build here as signs are recognized.
        </p>
      )}
    </div>
  )
}
