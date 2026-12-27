import { memo, useEffect, useMemo, useState } from 'react'
import { type WidgetSize, widgetTypeClass } from '@atom63/ui-react/widgets'
import { cn } from '../utils'

const pad = (n: number) => n.toString().padStart(2, '0')

function readTimeParts(formatter: Intl.DateTimeFormat, date: Date) {
  const parts = formatter.formatToParts(date)
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find(part => part.type === type)?.value ?? 0)
  return { hour: read('hour'), minute: read('minute'), second: read('second') }
}

function ClockSeparator() {
  return (
    <div className="gap-y-wu-6 me-wu-2 flex flex-col" data-slot="zoned-clock-separator">
      <span className="bg-muted-foreground/25 size-wu-3 block" />
      <span className="bg-muted-foreground/25 size-wu-3 block" />
    </div>
  )
}

function useNow() {
  // Null on the first render so server and client agree; the clock only starts
  // once mounted, which is also what keeps the tick out of hydration.
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    setNow(new Date())
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  return now
}

export interface ZonedClockProps {
  className?: string
  /** Render a fixed instant instead of ticking — for tests and stories. */
  now?: Date
  /** Footprint for `display-compact` digits. Defaults to `small`. */
  size?: WidgetSize
  /** IANA zone, e.g. `America/Los_Angeles`. */
  timeZone: string
  /** Short suffix beside the date, e.g. `PT`. */
  zoneLabel: string
}

/**
 * Live digital clock pinned to a named zone rather than the visitor's browser
 * one — the point of a place widget is the time THERE. Package DigitalClock
 * reads the local zone, so it cannot stand in.
 *
 * Type sizes use the widget type ramp so they track `--widget-u` as the tile
 * resizes.
 */
export const ZonedClock = memo(function ZonedClock({
  className,
  now: fixedNow,
  size = 'small',
  timeZone,
  zoneLabel,
}: ZonedClockProps) {
  const tickingNow = useNow()
  const now = fixedNow ?? tickingNow

  // Rebuilding two Intl.DateTimeFormats every second is a real cost — the
  // constructor resolves locale data — and the zone only changes with the prop.
  const formatters = useMemo(
    () => ({
      date: new Intl.DateTimeFormat('en-US', {
        timeZone,
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      }),
      time: new Intl.DateTimeFormat('en-US', {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }),
    }),
    [timeZone]
  )

  if (!now) {
    return (
      <div
        className={cn('flex flex-col items-center', className, 'gap-wu-4')}
        data-slot="zoned-clock"
      >
        <div
          className={cn(
            'text-muted-foreground/50 tracking-wide uppercase opacity-0',
            widgetTypeClass('label')
          )}
        >
          Wed, Jan 1 · {zoneLabel}
        </div>
        <div
          className={cn(
            'font-digital gap-wu-6 flex flex-row items-center tabular-nums opacity-0',
            widgetTypeClass('display-compact', size)
          )}
          data-slot="zoned-clock-time"
        >
          <div>00</div>
          <ClockSeparator />
          <div>00</div>
          <ClockSeparator />
          <div>00</div>
        </div>
      </div>
    )
  }

  const { hour, minute, second } = readTimeParts(formatters.time, now)
  const date = formatters.date.format(now)

  return (
    <div
      className={cn('mx-auto flex min-w-0 flex-col items-center', className, 'gap-wu-4')}
      data-slot="zoned-clock"
    >
      <div
        className={cn(
          'text-muted-foreground gap-wu-5 flex items-baseline tracking-wide uppercase',
          widgetTypeClass('label')
        )}
      >
        <span data-slot="zoned-clock-date">{date}</span>
        <span aria-hidden className="opacity-50">
          ·
        </span>
        <span className="text-foreground/70 font-medium">{zoneLabel}</span>
      </div>
      <div
        aria-label={`${pad(hour)}:${pad(minute)}:${pad(second)} ${zoneLabel}`}
        className={cn(
          'font-digital gap-wu-6 flex flex-row items-center justify-center text-center tabular-nums',
          widgetTypeClass('display-compact', size)
        )}
        data-slot="zoned-clock-time"
        role="timer"
      >
        <div className="will-change-contents">{pad(hour)}</div>
        <ClockSeparator />
        <div className="will-change-contents">{pad(minute)}</div>
        <ClockSeparator />
        <div className="will-change-contents">{pad(second)}</div>
      </div>
    </div>
  )
})
