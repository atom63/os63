import type { CSSProperties } from 'react'
import { useSyncExternalStore } from 'react'

/** Tailwind's breakpoints in px. The apps do not override them. */
const BREAKPOINTS = [
  { min: 640, name: 'sm' },
  { min: 768, name: 'md' },
  { min: 1024, name: 'lg' },
  { min: 1280, name: 'xl' },
  { min: 1536, name: '2xl' },
] as const

/** The width at the end of the bar. A wider window fills it. */
const SCALE_END = 1920

const position = (width: number) => `${(Math.min(width, SCALE_END) / SCALE_END) * 100}%`

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange)
  return () => window.removeEventListener('resize', onChange)
}

export function useViewportWidth() {
  return useSyncExternalStore(subscribe, () => window.innerWidth)
}

/** The breakpoint in force at a width. `base` is below the first one. */
export function breakpointAt(width: number) {
  return BREAKPOINTS.filter(({ min }) => width >= min).at(-1)?.name ?? 'base'
}

/** The window's width on a bar with a tick at each breakpoint. The section title says the same. */
export function ViewportMeter({ width }: { width: number }) {
  const current = breakpointAt(width)

  return (
    <div aria-hidden="true" className="a63-dev-viewport">
      <div
        className="a63-dev-viewport-track"
        // eslint-disable-next-line atom63/no-inline-style -- a position computed at runtime
        style={{ '--dev-viewport-at': position(width) } as CSSProperties}
      />
      {BREAKPOINTS.map(({ min, name }) => (
        <span
          className="a63-dev-viewport-tick"
          data-current={name === current ? '' : undefined}
          key={name}
          // eslint-disable-next-line atom63/no-inline-style -- a position computed at runtime
          style={{ '--dev-viewport-at': position(min) } as CSSProperties}
        >
          {name}
        </span>
      ))}
    </div>
  )
}
