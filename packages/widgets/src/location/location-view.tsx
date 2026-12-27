import { Icons } from '@atom63/icons/icons'
import { Button } from '@atom63/ui-react'
import { memo } from 'react'
import {
  type WidgetSize,
  widgetTypeClass,
  widgetClampReliefClass,
  widgetInsetClass,
} from '@atom63/ui-react/widgets'
import { useWidgetSurfaceSize } from '@atom63/ui-react/widgets/primitives'
import { WidgetHostedShell } from '@atom63/ui-react/widgets/runtime'
import { getWidgetSkeletonFace, getWidgetSkeletonShapes, WidgetSkeleton } from '../skeleton'
import { getLocationForecastSkeletonShapes } from '../skeleton/layouts'
import { cn, WIDGET_CONTROL_TYPE_CLASS } from '../utils'
import type { WeatherData } from '../weather/types'
import { ForecastAside } from '../weather/weather-view'
import type { LocationData } from './types'
import { ZonedClock } from './zoned-clock'

/**
 * Deliberately not `WidgetStateFeedback`. That component is the tile-level
 * state surface and renders a dashed panel that owns the whole card; here the
 * failure is scoped to one reading sitting beside a clock that is still
 * perfectly valid. Same reason `LoadingConditions` is a shaped skeleton rather
 * than a spinner — the tile keeps its composition and only the failed part
 * degrades. Copy is kept in step with `WeatherView` on purpose.
 */
function LocationEmpty({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="gap-wu-6 flex flex-col" data-slot="location-empty">
      <p className={cn('text-destructive-text', widgetTypeClass('body'))}>{message}</p>
      {onRetry ? (
        <Button
          className={cn('w-fit', WIDGET_CONTROL_TYPE_CLASS.body)}
          onClick={onRetry}
          size="sm"
          type="button"
          tone="neutral"
          variant="ghost"
        >
          Try again
        </Button>
      ) : null}
    </div>
  )
}

/** The pin is as tall as the `title` type beside it. */
const PLACE_PIN_CLASS: Record<WidgetSize, string> = {
  small: 'size-wu-20',
  medium: 'size-wu-22',
  large: 'size-wu-24',
}

/** Pin + place name — the heading, and the subject the whole tile hangs off. */
function PlaceHeading({
  align,
  place,
  size,
}: {
  align: 'center' | 'start'
  place: string
  size: WidgetSize
}) {
  return (
    <h3
      className={cn(
        'flex min-w-0 items-center tracking-tight opacity-85',
        align === 'center' ? 'justify-center' : 'justify-start',
        'gap-wu-6 pt-wu-4 leading-none',
        widgetTypeClass('title', size)
      )}
    >
      <Icons.location aria-hidden className={cn('shrink-0', PLACE_PIN_CLASS[size])} />
      <span className={cn('truncate', widgetClampReliefClass())}>{place}</span>
    </h3>
  )
}

function LoadingConditions() {
  return (
    <div className="gap-wu-10 flex items-center">
      <div aria-hidden className="bg-foreground/10 h-wu-48 w-wu-80 rounded-md" />
      <Icons.spinner
        aria-hidden
        className="text-foreground/70 size-wu-14 shrink-0 animate-spin motion-reduce:animate-none"
      />
    </div>
  )
}

/**
 * Temperature + condition + H/L. The H/L pair stays inline under the condition
 * at every footprint.
 */
function Conditions({ data, size }: { data: WeatherData; size: WidgetSize }) {
  return (
    <div className="gap-x-wu-10 grid grid-cols-[auto_minmax(0,1fr)] items-center">
      <button
        aria-label={`Temperature ${data.current.temp} degrees ${data.unit}. Activate to switch unit.`}
        className={cn(
          'relative flex cursor-pointer items-center self-center rounded-md text-start outline-none',
          'min-h-11 touch-manipulation',
          'before:absolute before:inset-x-0 before:top-1/2 before:min-h-[var(--widget-interaction-target)] before:-translate-y-1/2',
          'duration-normal ease-standard transition-opacity hover:opacity-90',
          'focus-visible:outline-ring focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2',
          'motion-reduce:transition-none',
          'gap-wu-4'
        )}
        onClick={data.onToggleUnit}
        type="button"
      >
        <span
          className={cn(
            'leading-none tracking-tighter tabular-nums',
            widgetTypeClass('display', size)
          )}
        >
          {data.current.temp}
        </span>
        <span className="gap-wu-2 flex flex-col items-center justify-center">
          <span className="size-wu-22 drop-shadow-sm">{data.current.icon}</span>
          <span
            className={cn(
              'leading-none font-semibold tracking-normal tabular-nums opacity-80',
              widgetTypeClass('body', size)
            )}
          >
            °{data.unit}
          </span>
        </span>
      </button>

      <div className="gap-wu-4 flex min-w-0 flex-col justify-center">
        <span
          className={cn(
            'line-clamp-2 min-w-0 leading-tight font-medium tracking-tight',
            // `body`, not `title`: this is the supporting fact under the
            // temperature, and `WeatherView` already renders the SAME string at
            // `body`/500. At `title` it matched the place heading size, ran the
            // full width of the column at 1×1, and wrapped the moment the
            // reading was two words ("Partly cloudy"), which pushed the H/L row
            // and the clock panel below it. It also tracked `'small'` at every
            // footprint, so it shrank in relative terms as the tile grew.
            widgetTypeClass('body', size),
            // `line-clamp` clips at exactly line-height × 2, which shaves the
            // descender off a trailing "cloudy" even when nothing truncates.
            widgetClampReliefClass()
          )}
          title={data.current.condition}
        >
          {data.current.condition}
        </span>
        <span
          // `label`, not `body`: H/L is legend copy for the temperature, and
          // at `body` it now matched the condition it sits under. Uppercase
          // and 70% opacity alone are not a hierarchy step.
          className={cn(
            'gap-x-wu-8 flex shrink-0 items-center leading-none tracking-wide uppercase tabular-nums opacity-70',
            widgetTypeClass('label', size)
          )}
        >
          <span className="whitespace-nowrap">
            <span className="opacity-60">H</span> {data.current.high}°
          </span>
          <span className="whitespace-nowrap">
            <span className="opacity-60">L</span> {data.current.low}°
          </span>
        </span>
      </div>
    </div>
  )
}

/**
 * Chrome-less location body: a place, and the two facts that make it feel
 * present — what it is like there, and what time it is there. The World Clock
 * reading, not weather with a clock bolted under it: the pin and the place name
 * are the heading at every size, and the clock is the second fact, never the
 * subject.
 *
 * Data-agnostic by design — the host fetches and passes conditions down, the
 * same contract `WeatherView` uses.
 *
 * Authored in design px against `--widget-u` rather than Tailwind spacing, so
 * one composition serves atom63.io's fluid column and the os63 desktop's fixed
 * cell. Both hosts publish the unit — fluid grids via `WidgetViewport`, OS63
 * via `widgetUnitStyle()` on the desktop tile.
 */
export const LocationContent = memo(
  ({
    aside = 'clock',
    data,
    error,
    isLoading,
    onRetry,
    place,
    timeZone,
    zoneLabel,
  }: LocationData) => {
    const size = useWidgetSurfaceSize() ?? 'small'
    // Only 2×1 splits into columns. The split exists because a wide, short box
    // cannot stack two readings without squashing both — it is not a "bigger =
    // more columns" rule. 2×2 is square again, so it returns to the stack and
    // simply gets more room, which is the additive direction the sizes follow.
    const isSideBySide = size === 'medium'

    const conditions = (
      <>
        {isLoading ? <LoadingConditions /> : null}
        {!isLoading && (error || !data) ? (
          <LocationEmpty message="Unable to load weather" onRetry={onRetry} />
        ) : null}
        {!isLoading && data ? <Conditions data={data} size={size} /> : null}
      </>
    )

    const clock = <ZonedClock size={size} timeZone={timeZone} zoneLabel={zoneLabel} />

    // 2×1 turns the stack into two columns: the place and its conditions stay
    // together on the left as one reading, the clock gets its own panel on the
    // right rather than being squashed into a short second row.
    if (isSideBySide) {
      return (
        <div
          className={cn('flex min-h-0 flex-1 flex-row', widgetInsetClass(size, 'face'))}
          data-slot="location-content"
        >
          <section
            aria-label={`Weather in ${place}`}
            className="gap-wu-10 flex min-h-0 min-w-0 flex-1 flex-col justify-center"
          >
            <PlaceHeading align="start" place={place} size={size} />
            <div className="flex min-h-0 flex-1 items-center">{conditions}</div>
          </section>

          {/* With the forecast aside the split matches Weather at 2×1: a
              hairline, then the coming days. Without data the left column
              carries the loading or retry state on its own. */}
          {aside === 'forecast' ? (
            data ? (
              <ForecastAside forecast={data.forecast} />
            ) : null
          ) : (
            <section
              aria-label={`${zoneLabel} time`}
              className="border-border/40 bg-background/95 text-foreground shadow-elevation-1 px-wu-10 py-wu-8 flex min-h-0 w-2/5 shrink-0 flex-col items-center justify-center rounded-lg border"
            >
              {clock}
            </section>
          )}
        </div>
      )
    }

    return (
      <div
        className={cn('flex min-h-0 flex-1 flex-col', widgetInsetClass(size, 'face'))}
        data-slot="location-content"
      >
        <section
          aria-label={`Weather in ${place}`}
          className="gap-wu-8 relative flex min-h-0 flex-1 flex-col justify-start"
        >
          <PlaceHeading align="center" place={place} size={size} />
          <div className="flex min-h-0 flex-1 items-center justify-center">{conditions}</div>
        </section>

        <section
          aria-label={`${zoneLabel} time`}
          className="border-border/40 bg-background/95 text-foreground shadow-elevation-1 px-wu-10 py-wu-8 flex min-h-0 flex-1 flex-col items-center justify-center rounded-lg border"
        >
          {clock}
        </section>
      </div>
    )
  }
)

LocationContent.displayName = 'LocationContent'

export const LocationView = memo(({ size, ...content }: LocationData & { size: WidgetSize }) =>
  content.isLoading && !content.error ? (
    <WidgetSkeleton
      label="Loading weather"
      face={getWidgetSkeletonFace('location')}
      shapes={
        content.aside === 'forecast' && size === 'medium'
          ? getLocationForecastSkeletonShapes()
          : getWidgetSkeletonShapes('location', size)
      }
      size={size}
    />
  ) : (
    <WidgetHostedShell
      aria-busy={content.isLoading || undefined}
      aria-label={
        content.aside === 'forecast' && size === 'medium'
          ? `${content.place} weather`
          : `${content.place} weather and ${content.zoneLabel} time`
      }
      className={content.data?.tone ? '[text-shadow:var(--a63-weather-text-shadow)]' : undefined}
      contentKey={size}
      // Keep kind="location" so chrome stays on the shared rim. Tone alone opts
      // the FACE into weather condition artwork / foreground via the widget
      // contract — same face specialization Weather uses.
      data-weather-tone={content.data?.tone}
      data-widget-kind="location"
      size={size}
    >
      <LocationContent {...content} />
    </WidgetHostedShell>
  )
)

LocationView.displayName = 'LocationView'
