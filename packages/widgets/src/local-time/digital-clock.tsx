import { memo, useEffect, useState } from 'react'
import { type WidgetSize, widgetTypeClass } from '@atom63/ui-react/widgets'
import { cn } from '../utils'

const pad = (n: number) => n.toString().padStart(2, '0')

/**
 * Readout size per footprint. These are composition calls, not a ramp step:
 *
 * - 2×1 has no analog face, so the readout IS the tile and keeps its 80.
 * - 2×2 puts the analog face above it, so the readout is the SECOND reading and
 *   steps down to the ramp's `display-compact` — the role the Location widget's
 *   `ZonedClock` already uses for a digital readout that shares its tile. At 80
 *   it rendered 58.75px and 255px wide inside a 384px tile, so the two clocks
 *   competed instead of one leading.
 */
const READOUT = {
  small: widgetTypeClass('display-compact', 'small'),
  medium: 'text-wu-80',
  large: widgetTypeClass('display-compact', 'large'),
} as const satisfies Record<WidgetSize, string>

function ClockSeparator() {
  return (
    <div className="gap-y-wu-11 me-wu-3 flex flex-col" data-slot="digital-clock-separator">
      <span className="bg-muted-foreground/50 size-wu-5 block" />
      <span className="bg-muted-foreground/50 size-wu-5 block" />
    </div>
  )
}

export const DigitalClock = memo(({ size = 'medium' }: { size?: WidgetSize }) => {
  const [time, setTime] = useState<Date | null>(null)

  useEffect(() => {
    setTime(new Date())
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  if (!time) {
    return <div className="opacity-0">00:00:00</div>
  }

  return (
    <div
      className={cn(
        'font-digital gap-wu-11 flex flex-row items-center justify-center text-center tabular-nums',
        // Digits at this size read blunt at their default tracking — the
        // counters stay wide while the figure grows — and 700 made a
        // seven-glyph readout a slab. Same correction the Achievements
        // figures take.
        'leading-none font-semibold tracking-tight',
        READOUT[size]
      )}
      data-slot="digital-clock"
    >
      <div className="will-change-contents">{pad(time.getHours())}</div>
      <ClockSeparator />
      <div className="will-change-contents">{pad(time.getMinutes())}</div>
      <ClockSeparator />
      <div className="will-change-contents">{pad(time.getSeconds())}</div>
    </div>
  )
})

DigitalClock.displayName = 'DigitalClock'
