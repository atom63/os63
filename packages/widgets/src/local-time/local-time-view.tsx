import { memo } from 'react'
import { widgetInsetClass, type WidgetSize, widgetTypeClass } from '@atom63/ui-react/widgets'
import { useWidgetSurfaceSize, WidgetCardContent } from '@atom63/ui-react/widgets/primitives'
import { WidgetHostedShell } from '@atom63/ui-react/widgets/runtime'
import { cn } from '../utils'
import { AnalogClock } from './analog-clock'
import { getClockOffset, getClockTime, useNow } from './clock-time'
import { CLOCK_FACE_CLASS } from './face'
import type { LocalTimeData } from './types'

/** One dial with its city and how far its clock is from this one. */
function CityClock({
  large,
  name,
  now,
  timeZone,
}: {
  large: boolean
  name: string
  now: Date
  /** The device's own clock without one. */
  timeZone?: string
}) {
  const offset = timeZone ? getClockOffset(now, timeZone) : null
  const day = offset?.day ?? 'Today'
  const hours = offset?.hours ?? 'Local'
  const size = large ? 'large' : 'medium'

  return (
    <div
      className={cn('flex min-w-0 flex-col items-center text-center', 'gap-wu-11')}
      data-slot="local-time-city"
    >
      <AnalogClock
        className={large ? 'w-wu-164' : undefined}
        label={name}
        time={getClockTime(now, timeZone)}
      />
      <div className="flex w-full min-w-0 flex-col leading-tight">
        <span className={cn('truncate font-medium', widgetTypeClass('label', size))}>{name}</span>
        {/* Four in a row leave no width for both on one line. */}
        {(large ? [`${day}, ${hours}`] : [day, hours]).map(line => (
          <span className={cn('truncate opacity-65', widgetTypeClass('label', size))} key={line}>
            {line}
          </span>
        ))}
      </div>
    </div>
  )
}

interface LocalTimeViewProps {
  data: LocalTimeData
  size: WidgetSize
  className?: string
}

/** One dial that fills the tile at 1×1, and four cities, in a row at 2×1 and two by two at 2×2. */
export const LocalTimeView = memo(({ data, size, className }: LocalTimeViewProps) => {
  const now = useNow()

  if (size === 'small') {
    return (
      <div
        className={cn('flex min-h-0 flex-1 items-center justify-center', className)}
        data-slot="local-time-view"
      >
        <AnalogClock label={data.location} name={data.location} ticks time={getClockTime(now)} />
      </div>
    )
  }

  const large = size === 'large'
  return (
    <div
      className={cn(
        'grid min-h-0 flex-1 grid-cols-2 content-center items-center',
        large ? 'gap-wu-22' : 'gap-wu-16 grid-cols-4',
        className
      )}
      data-slot="local-time-view"
    >
      <CityClock large={large} name={data.location} now={now} />
      {data.cities?.slice(0, 3).map(city => (
        <CityClock
          key={city.timeZone}
          large={large}
          name={city.name}
          now={now}
          timeZone={city.timeZone}
        />
      ))}
    </div>
  )
})

LocalTimeView.displayName = 'LocalTimeView'

/** The clock without its card. It reads its size from the nearest widget surface. */
export const LocalTimeContent = memo(({ data }: { data: LocalTimeData }) => (
  <LocalTimeView data={data} size={useWidgetSurfaceSize() ?? 'small'} />
))

LocalTimeContent.displayName = 'LocalTimeContent'

export interface LocalTimeWidgetViewProps {
  className?: string
  data: LocalTimeData
  size: WidgetSize
}

export const LocalTimeWidgetView = memo(({ className, data, size }: LocalTimeWidgetViewProps) => (
  <WidgetHostedShell
    className={cn(CLOCK_FACE_CLASS, className)}
    contentKey={size}
    data-widget-kind="local-time"
    data-widget-size={size}
    size={size}
  >
    <WidgetCardContent
      className={cn('flex min-h-0 flex-1 flex-col', widgetInsetClass(size, 'face', { gap: false }))}
    >
      <LocalTimeView data={data} size={size} />
    </WidgetCardContent>
  </WidgetHostedShell>
))

LocalTimeWidgetView.displayName = 'LocalTimeWidgetView'
