import { Badge } from '@atom63/ui-react'
import { memo, useEffect, useMemo, useState } from 'react'
import {
  WIDGET_BODY_GAP,
  wu,
  type WidgetSize,
  widgetTypeClass,
  widgetClampReliefClass,
  widgetInsetClass,
} from '@atom63/ui-react/widgets'
import {
  useWidgetSurfaceSize,
  WidgetCardContent,
  WidgetCardHeader,
  WidgetCardTitle,
} from '@atom63/ui-react/widgets/primitives'
import { WidgetHostedShell } from '@atom63/ui-react/widgets/runtime'
import { cn } from '../utils'
import { AnalogClock } from './analog-clock'
import { DigitalClock } from './digital-clock'
import type { LocalTimeData } from './types'

const WEEKDAY_FORMAT: Intl.DateTimeFormatOptions = { weekday: 'short' }
const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  month: '2-digit',
  day: '2-digit',
}

const LOCAL_TIME_LAYOUT_KEY: Record<WidgetSize, string> = {
  small: 'analog',
  medium: 'digital',
  large: 'analog-and-digital',
}

const HOSTED_CONTENT_CLASS: Record<WidgetSize, string> = {
  small: 'flex min-h-0 flex-1 flex-col overflow-visible',
  medium: 'flex min-h-0 flex-1 flex-col overflow-visible',
  large: 'flex min-h-0 flex-1 flex-col items-center justify-center overflow-visible',
}

function useDateInfo() {
  const [now, setNow] = useState<Date | null>(null)

  useEffect(() => {
    setNow(new Date())
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  return useMemo(() => {
    if (!now) return null
    return {
      weekday: now.toLocaleDateString('en-US', WEEKDAY_FORMAT),
      dateString: now.toLocaleDateString('en-US', DATE_FORMAT),
    }
  }, [now])
}

/**
 * Shared per-size clock body used by both LocalTimeView (prop-driven) and
 * LocalTimeContent (context-driven). Analog for small, digital+date otherwise.
 * className is forwarded to the clock root so LocalTimeView's className prop
 * works without duplication.
 */
function LocalTimeBody({
  data,
  size,
  className,
}: {
  data: LocalTimeData
  size: WidgetSize | undefined
  className?: string
}) {
  const dateInfo = useDateInfo()

  // 1×1 is a clock face, not a titled panel: the dial identifies the widget on
  // its own, so the chrome label is dropped (see LocalTimeHeader) and the dial
  // plus its city caption centre as one group in the full tile.
  if (size === 'small') {
    return (
      <div
        className={cn('flex min-h-0 flex-1 flex-col items-center justify-center', className)}
        data-slot="local-time-view"
        style={{ gap: wu(WIDGET_BODY_GAP.small) }}
      >
        {/* Design px, not CSS px — 164 renders the same 120px face at the
            canonical cell. See AnalogClockProps.size. */}
        <AnalogClock size={164} />
        <span
          className={cn(
            'text-muted-foreground max-w-full truncate text-center leading-none font-medium',
            widgetTypeClass('label', 'small'),
            widgetClampReliefClass()
          )}
        >
          {data.location}
        </span>
      </div>
    )
  }

  // 2×2 shows what both smaller sizes show: 1×1's analog face and 2×1's digital
  // readout, the way a desk clock carries both. Reusing 2×1's single row left
  // the readout pinned to the bottom of a square with nothing above it.
  if (size === 'large') {
    return (
      <div
        className={cn('flex flex-col items-center justify-center', className, 'gap-wu-27')}
        data-slot="local-time-view"
      >
        {/* Design px — 204 renders the same 150px face at the canonical cell. */}
        <AnalogClock size={204} />
        <div className="gap-wu-22 flex items-center">
          {dateInfo && (
            <div className="flex flex-col">
              {/* `title`, not `stat`: a three-letter weekday is the heading of the
                  date block, not a figure. At `stat` it was sized to compete with
                  the digital readout beside it, and the 300-weight date under it
                  was too light to read as its pair. */}
              <span className={cn('uppercase', widgetTypeClass('title', 'large'))}>
                {dateInfo.weekday}
              </span>
              <span className={cn('text-muted-foreground', widgetTypeClass('body', 'large'))}>
                {dateInfo.dateString}
              </span>
            </div>
          )}
          <DigitalClock size="large" />
        </div>
      </div>
    )
  }

  return (
    <div className={cn('flex items-center', className, 'gap-wu-22')} data-slot="local-time-view">
      {dateInfo && (
        <div className="flex flex-col">
          {/* `title`, not `stat`: a three-letter weekday is the heading of the
              date block, not a figure. At `stat` it was sized to compete with
              the digital readout beside it, and the 300-weight date under it
              was too light to read as its pair. */}
          <span className={cn('uppercase', widgetTypeClass('title', 'medium'))}>
            {dateInfo.weekday}
          </span>
          <span className={cn('text-muted-foreground', widgetTypeClass('body', 'medium'))}>
            {dateInfo.dateString}
          </span>
        </div>
      )}
      <DigitalClock size="medium" />
    </div>
  )
}

interface LocalTimeViewProps {
  data: LocalTimeData
  size: WidgetSize
  className?: string
}

/**
 * Headless local-time view.
 * Renders the analog face (1×1), the digital readout with date (2×1), or both
 * together (2×2).
 */
export const LocalTimeView = memo(({ data, size, className }: LocalTimeViewProps) => (
  <LocalTimeBody data={data} size={size} className={className} />
))

LocalTimeView.displayName = 'LocalTimeView'

interface LocalTimeContentProps {
  data: LocalTimeData
}

/**
 * Chrome-less local-time content block.
 * Reads size from the nearest WidgetSurface context (via useWidgetSurfaceSize)
 * and renders analog (1×1), digital+date (2×1), or both (2×2).
 */
export const LocalTimeContent = memo(({ data }: LocalTimeContentProps) => (
  <LocalTimeBody data={data} size={useWidgetSurfaceSize()} />
))

LocalTimeContent.displayName = 'LocalTimeContent'

const LocalTimeHeader = memo<{ data: LocalTimeData; size: WidgetSize }>(({ data, size }) => {
  // 1×1 runs chrome-less — the face carries the identity and the city caption.
  if (size === 'small') return null

  return (
    <WidgetCardHeader>
      <WidgetCardTitle>Local Time</WidgetCardTitle>
      <Badge variant="secondary">{data.location}</Badge>
    </WidgetCardHeader>
  )
})

LocalTimeHeader.displayName = 'LocalTimeHeader'

const LocalTimeBodyLayout = memo<{ data: LocalTimeData; size: WidgetSize }>(({ data, size }) => {
  if (size === 'small') {
    // No header above it, so the body owns the top inset too.
    return (
      <WidgetCardContent
        className={cn(
          HOSTED_CONTENT_CLASS[size],
          widgetInsetClass('small', 'face', { gap: false })
        )}
      >
        <LocalTimeContent data={data} />
      </WidgetCardContent>
    )
  }

  // The 2×1 tile anchors its content to the bottom edge. The square 2×2
  // centers it.
  return (
    <WidgetCardContent className={HOSTED_CONTENT_CLASS[size]}>
      <div className={size === 'large' ? 'my-auto shrink-0' : 'mt-auto shrink-0'}>
        <LocalTimeContent data={data} />
      </div>
    </WidgetCardContent>
  )
})

LocalTimeBodyLayout.displayName = 'LocalTimeBodyLayout'

const LocalTimeLayout = memo<{ data: LocalTimeData; size: WidgetSize }>(({ data, size }) => (
  <>
    <LocalTimeHeader data={data} size={size} />
    <LocalTimeBodyLayout data={data} size={size} />
  </>
))

LocalTimeLayout.displayName = 'LocalTimeLayout'

const LocalTimeHostedView = memo<{
  className?: string
  data: LocalTimeData
  size: WidgetSize
}>(({ className, data, size }) => (
  <WidgetHostedShell
    className={className}
    contentKey={LOCAL_TIME_LAYOUT_KEY[size]}
    data-widget-kind="local-time"
    data-widget-size={size}
    size={size}
  >
    <LocalTimeLayout data={data} size={size} />
  </WidgetHostedShell>
))

LocalTimeHostedView.displayName = 'LocalTimeHostedView'

interface LocalTimeWidgetViewProps {
  className?: string
  data: LocalTimeData
  size: WidgetSize
}

export const LocalTimeWidgetView = memo(({ className, data, size }: LocalTimeWidgetViewProps) => (
  <LocalTimeHostedView className={className} data={data} size={size} />
))

LocalTimeWidgetView.displayName = 'LocalTimeWidgetView'

export type { LocalTimeWidgetViewProps }
