type SignalMarkProps = {
  className?: string
  animated?: boolean
}

/**
 * The recurring visual signature of Sign2Voice: a small constellation of
 * points and connecting lines that stands in for a hand-landmark mesh.
 * Used in the nav mark, section dividers, and empty/loading states so the
 * product's core idea (landmarks -> signal) stays visible throughout the UI.
 */
export function SignalMark({ className = '', animated = false }: SignalMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      <g
        stroke="var(--color-signal-amber)"
        strokeWidth="1.4"
        fill="none"
        opacity="0.9"
      >
        <path d="M9 21 L13 12 L19 10 L23 16 L19 23 L13 22 Z" />
      </g>
      {[
        { cx: 9, cy: 21, fill: 'var(--color-signal-teal)', delay: '0ms' },
        { cx: 13, cy: 12, fill: 'var(--color-signal-teal)', delay: '120ms' },
        { cx: 19, cy: 10, fill: 'var(--color-signal-amber)', delay: '240ms' },
        { cx: 23, cy: 16, fill: 'var(--color-signal-amber)', delay: '360ms' },
        { cx: 19, cy: 23, fill: 'var(--color-signal-teal)', delay: '480ms' },
        { cx: 13, cy: 22, fill: 'var(--color-signal-teal)', delay: '600ms' },
      ].map((dot, i) => (
        <circle
          key={i}
          cx={dot.cx}
          cy={dot.cy}
          r="1.7"
          fill={dot.fill}
          style={
            animated
              ? {
                  animation: 'signal-pulse 1.8s ease-in-out infinite',
                  animationDelay: dot.delay,
                  transformOrigin: `${dot.cx}px ${dot.cy}px`,
                }
              : undefined
          }
        />
      ))}
      {animated && (
        <style>{`
          @keyframes signal-pulse {
            0%, 100% { opacity: 0.55; transform: scale(1); }
            50% { opacity: 1; transform: scale(1.35); }
          }
        `}</style>
      )}
    </svg>
  )
}
