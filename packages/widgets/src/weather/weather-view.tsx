import type { ComponentProps, ReactNode } from 'react'
import { memo } from 'react'
import {
  type WidgetSize,
  widgetTypeClass,
  widgetInsetClass,
  widgetClampReliefClass,
} from '@atom63/ui-react/widgets'
import { cn } from '../utils'
import { useWidgetSurfaceSize } from '@atom63/ui-react/widgets/primitives'
import { WidgetHostedShell } from '@atom63/ui-react/widgets/runtime'
import { getWidgetSkeletonFace, getWidgetSkeletonShapes, WidgetSkeleton } from '../skeleton'
import { readLastWeatherTone } from './last-tone'
import type { WeatherData, WeatherForecastDay, WeatherHour } from './types'

/** A button in the face's own type and colour, with a full target around its text. */
function FaceButton({ className, ...props }: ComponentProps<'button'>) {
  return (
    <button
      className={cn(
        'outline-ring relative cursor-pointer touch-manipulation rounded-sm whitespace-nowrap transition-opacity before:absolute before:inset-x-0 before:top-1/2 before:min-h-[var(--widget-interaction-target)] before:-translate-y-1/2 hover:opacity-70 focus-visible:outline-2',
        className
      )}
      {...props}
      type="button"
    />
  )
}

function TemperatureButton({ data, size }: { data: WeatherData; size: WidgetSize }) {
  return (
    <FaceButton
      aria-label={`${data.current.temp}°${data.unit}, switch to ${data.unit === 'F' ? 'Celsius' : 'Fahrenheit'}`}
      className={cn(
        'self-start leading-none font-light tracking-tighter',
        widgetTypeClass('display', size)
      )}
      data-slot="weather-temp-button"
      onClick={data.onToggleUnit}
    >
      {data.current.temp}°
    </FaceButton>
  )
}

function Location({ name, size }: { name: string; size: WidgetSize }) {
  return (
    <span
      className={cn(
        'truncate leading-tight',
        widgetTypeClass('title', size),
        widgetClampReliefClass()
      )}
    >
      {name}
    </span>
  )
}

function HighLow({ current, size }: { current: WeatherData['current']; size: WidgetSize }) {
  return (
    <span
      className={cn('text-weather-muted whitespace-nowrap', widgetTypeClass('body', size))}
      data-slot="weather-muted"
    >
      H:{current.high}°{'  '}L:{current.low}°
    </span>
  )
}

/** 1×1: the city and temperature above, the sky below. */
const CurrentConditions = memo(({ data }: { data: WeatherData }) => (
  <div className="flex min-w-0 flex-1 flex-col justify-between" data-slot="weather-current">
    <div className="gap-wu-6 flex min-w-0 flex-col">
      <Location name={data.location} size="small" />
      <TemperatureButton data={data} size="small" />
    </div>
    <div className="flex min-w-0 flex-col">
      <div className="mb-wu-6 size-wu-27" data-slot="weather-current-icon">
        {data.current.icon}
      </div>
      <span className={cn('truncate font-medium', widgetTypeClass('body', 'small'))}>
        {data.current.condition}
      </span>
      <HighLow current={data.current} size="small" />
    </div>
  </div>
))

CurrentConditions.displayName = 'CurrentConditions'

/** 2×1 and 2×2: the same reading on one line, the temperature leading and the sky trailing. */
function CurrentHeader({ data, size }: { data: WeatherData; size: WidgetSize }) {
  return (
    <div className="gap-wu-16 flex min-w-0 items-start justify-between" data-slot="weather-current">
      <div className="gap-wu-6 flex min-w-0 flex-col">
        <Location name={data.location} size={size} />
        <TemperatureButton data={data} size={size} />
      </div>
      <div className="flex min-w-0 flex-col items-end text-end">
        <div className="mb-wu-6 size-wu-27" data-slot="weather-current-icon">
          {data.current.icon}
        </div>
        <span className={cn('max-w-full truncate font-medium', widgetTypeClass('body', size))}>
          {data.current.condition}
        </span>
        <HighLow current={data.current} size={size} />
      </div>
    </div>
  )
}

const HourStrip = memo(({ hourly }: { hourly: WeatherHour[] }) => (
  <div className="flex min-w-0 justify-between" data-slot="weather-hours">
    {hourly.map(({ hour, icon, temp }) => (
      <div className="gap-wu-6 flex flex-col items-center" data-slot="weather-hour" key={hour}>
        <span
          className={cn('text-weather-muted', widgetTypeClass('label'))}
          data-slot="weather-muted"
        >
          {hour}
        </span>
        <div className="size-wu-27">{icon}</div>
        <span className={cn('font-medium tabular-nums', widgetTypeClass('label'))}>{temp}°</span>
      </div>
    ))}
  </div>
))

HourStrip.displayName = 'HourStrip'

const ForecastList = memo(({ forecast }: { forecast: WeatherForecastDay[] }) => (
  <div
    className="flex min-h-0 min-w-0 flex-1 flex-col justify-between"
    data-slot="weather-forecast"
  >
    {forecast.map(day => (
      <div
        className="flex items-center whitespace-nowrap"
        data-slot="weather-forecast-row"
        key={day.day}
      >
        <span className={cn('w-wu-80 font-medium', widgetTypeClass('body', 'large'))}>
          {day.day}
        </span>
        <div className="size-wu-27 shrink-0" data-slot="weather-forecast-icon">
          {day.icon}
        </div>
        <span
          className={cn('gap-wu-22 ms-auto flex tabular-nums', widgetTypeClass('body', 'large'))}
        >
          <span className="text-weather-muted" data-slot="weather-muted">
            {day.low}°
          </span>
          <span className="font-medium">{day.high}°</span>
        </span>
      </div>
    ))}
  </div>
))

ForecastList.displayName = 'ForecastList'

function Divider() {
  return (
    <div
      className="h-px shrink-0 bg-[color:var(--a63-weather-divider-color)]"
      data-slot="weather-divider"
    />
  )
}

/** The reading at 1×1, the next hours under it at 2×1, and the coming days as well at 2×2. */
export const WeatherContent = memo(({ data }: { data: WeatherData }) => {
  const size = useWidgetSurfaceSize() ?? 'small'

  if (size === 'small') {
    return <CurrentConditions data={data} />
  }

  if (size === 'medium') {
    return (
      <div className="flex size-full min-w-0 flex-col justify-between overflow-hidden">
        <CurrentHeader data={data} size={size} />
        <HourStrip hourly={data.hourly} />
      </div>
    )
  }

  return (
    <div className="gap-wu-16 flex size-full min-w-0 flex-col overflow-hidden">
      <CurrentHeader data={data} size={size} />
      <Divider />
      {data.hourly.length > 0 && (
        <>
          <HourStrip hourly={data.hourly} />
          <Divider />
        </>
      )}
      <ForecastList forecast={data.forecast} />
    </div>
  )
})

WeatherContent.displayName = 'WeatherContent'

const WEATHER_LAYOUT_KEY: Record<WidgetSize, string> = {
  small: 'current',
  medium: 'hours',
  large: 'hours-and-days',
}

function WeatherConditionSurface({ children, size }: { children: ReactNode; size: WidgetSize }) {
  return (
    <div
      className={cn('flex size-full min-h-0 flex-col', widgetInsetClass(size, 'face'))}
      data-slot="weather-condition-surface"
    >
      {children}
    </div>
  )
}

const WeatherHostedView = memo(({ data, size }: { data: WeatherData; size: WidgetSize }) => (
  <WidgetHostedShell
    className="[text-shadow:var(--a63-weather-text-shadow)]"
    contentClassName="min-h-0 flex-1 p-0"
    contentKey={WEATHER_LAYOUT_KEY[size]}
    data-widget-kind="weather"
    data-widget-size={size}
    data-weather-tone={data.tone ?? 'clear-day'}
    size={size}
  >
    <WeatherConditionSurface size={size}>
      <WeatherContent data={data} />
    </WeatherConditionSurface>
  </WidgetHostedShell>
))

WeatherHostedView.displayName = 'WeatherHostedView'

/** No reading and none to fall back on: the last sky, the city, and one quiet line that tries again. */
function WeatherUnavailable({
  location,
  onRetry,
  size,
}: {
  location?: string
  onRetry?: () => void
  size: WidgetSize
}) {
  return (
    <WidgetHostedShell
      className="[text-shadow:var(--a63-weather-text-shadow)]"
      contentClassName="min-h-0 flex-1 p-0"
      contentKey="unavailable"
      data-weather-tone={readLastWeatherTone()}
      data-widget-kind="weather"
      data-widget-size={size}
      size={size}
    >
      <WeatherConditionSurface size={size}>
        <div
          className="flex min-w-0 flex-1 flex-col justify-between"
          data-slot="weather-unavailable"
        >
          <div className="gap-wu-6 flex min-w-0 flex-col">
            {location && <Location name={location} size={size} />}
            <span
              aria-hidden
              className={cn('leading-none font-light', widgetTypeClass('display', size))}
            >
              --°
            </span>
          </div>
          <div className="gap-wu-11 flex min-w-0 flex-wrap items-baseline justify-between">
            <span
              className={cn('text-weather-muted', widgetTypeClass('body', size))}
              data-slot="weather-muted"
              role="status"
            >
              Weather unavailable
            </span>
            {onRetry && (
              <FaceButton
                className={cn('font-medium', widgetTypeClass('body', size))}
                onClick={onRetry}
              >
                Try again
              </FaceButton>
            )}
          </div>
        </div>
      </WeatherConditionSurface>
    </WidgetHostedShell>
  )
}

export interface WeatherViewProps {
  /** Null while the host is loading or after a failed fetch. */
  data: WeatherData | null
  isLoading?: boolean
  /** Named when there is no reading to take it from. */
  location?: string
  onRetry?: () => void
  size: WidgetSize
}

/** A reading stays up while a newer one loads or fails: old weather beats a warning. */
export const WeatherView = memo(
  ({ data, isLoading, location, onRetry, size }: WeatherViewProps) => {
    if (data) return <WeatherHostedView data={data} size={size} />

    if (isLoading) {
      return (
        <WidgetSkeleton
          label="Loading weather"
          face={getWidgetSkeletonFace('weather')}
          shapes={getWidgetSkeletonShapes('weather', size)}
          size={size}
        />
      )
    }

    return <WeatherUnavailable location={location} onRetry={onRetry} size={size} />
  }
)

WeatherView.displayName = 'WeatherView'
