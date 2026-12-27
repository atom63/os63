import type { ReactNode } from 'react'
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
import {
  resolveWidgetFeedbackState,
  widgetStateCopy,
  WidgetStateFeedback,
  type WidgetStateProps,
} from '@atom63/ui-react/widgets/state'
import { getWidgetSkeletonFace, getWidgetSkeletonShapes, WidgetSkeleton } from '../skeleton'
import type { WeatherData, WeatherForecastDay } from './types'

const CurrentConditions = memo(({ data }: { data: WeatherData }) => {
  const size = useWidgetSurfaceSize() ?? 'small'

  return (
    <div className="flex min-w-0 flex-1 flex-col justify-between" data-slot="weather-current">
      <span
        className={cn(
          'truncate leading-tight',
          widgetTypeClass('title', size),
          widgetClampReliefClass()
        )}
      >
        {data.location}
      </span>
      <button
        className={cn(
          'relative min-h-11 cursor-pointer touch-manipulation self-start leading-none font-extralight tracking-tighter whitespace-nowrap transition-opacity before:absolute before:inset-x-0 before:top-1/2 before:min-h-[var(--widget-interaction-target)] before:-translate-y-1/2 hover:opacity-70',
          widgetTypeClass('display', size)
        )}
        data-slot="weather-temp-button"
        onClick={data.onToggleUnit}
        type="button"
      >
        {data.current.temp}°{data.unit}
      </button>
      <div className="flex min-w-0 items-end justify-between">
        <div className="flex min-w-0 flex-col gap-px">
          <span className={cn('truncate font-medium', widgetTypeClass('body', size))}>
            {data.current.condition}
          </span>
          <span
            className={cn('text-weather-muted whitespace-nowrap', widgetTypeClass('body', size))}
            data-slot="weather-muted"
          >
            H:{data.current.high}°{'  '}L:{data.current.low}°
          </span>
        </div>
        <div className="size-10 shrink-0" data-slot="weather-current-icon">
          {data.current.icon}
        </div>
      </div>
    </div>
  )
})

CurrentConditions.displayName = 'CurrentConditions'

const ForecastList = memo(({ forecast }: { forecast: WeatherForecastDay[] }) => (
  <div className="flex min-w-0 flex-1 flex-col justify-center gap-2" data-slot="weather-forecast">
    {forecast.map(day => (
      <div
        className="flex items-center gap-2.5 whitespace-nowrap"
        data-slot="weather-forecast-row"
        key={day.day}
      >
        <span
          className={cn('text-weather-muted w-7', widgetTypeClass('label'))}
          data-slot="weather-muted"
        >
          {day.day}
        </span>
        <div className="size-6 shrink-0" data-slot="weather-forecast-icon">
          {day.icon}
        </div>
        <span className={cn('ms-auto tabular-nums', widgetTypeClass('label'))}>
          <span className="font-semibold">{day.high}°</span>
          {'  '}
          <span className="text-weather-muted" data-slot="weather-muted">
            {day.low}°
          </span>
        </span>
      </div>
    ))}
  </div>
))

ForecastList.displayName = 'ForecastList'

/** 2×1's right half: a hairline, then the coming days. Location reuses it. */
export function ForecastAside({ forecast }: { forecast: WeatherForecastDay[] }) {
  return (
    <>
      <div
        className="w-px shrink-0 self-stretch bg-[color:var(--a63-weather-divider-color)]"
        data-slot="weather-divider"
      />
      <ForecastList forecast={forecast} />
    </>
  )
}

export const WeatherContent = memo(({ data }: { data: WeatherData }) => {
  const size = useWidgetSurfaceSize()

  if (size === 'small') {
    return <CurrentConditions data={data} />
  }

  // 2×2 stacks instead of splitting. The side-by-side exists because a wide,
  // SHORT tile cannot fit conditions above a five-row list — it is not a
  // "bigger means more columns" rule. Stretched into a square it leaves the
  // conditions marooned in a tall left column and the forecast floating in a
  // tall right one. Stacked, the square shows what BOTH smaller sizes show:
  // 1×1's conditions at the top, 2×1's forecast underneath. Same order as the
  // iOS weather tile.
  if (size === 'large') {
    return (
      <div className="flex size-full min-w-0 flex-col gap-3 overflow-hidden">
        <CurrentConditions data={data} />
        <div
          className="h-px shrink-0 bg-[color:var(--a63-weather-divider-color)]"
          data-slot="weather-divider"
        />
        <ForecastList forecast={data.forecast} />
      </div>
    )
  }

  return (
    <div className="flex size-full min-w-0 gap-4 overflow-hidden">
      <CurrentConditions data={data} />
      <ForecastAside forecast={data.forecast} />
    </div>
  )
})

WeatherContent.displayName = 'WeatherContent'

const WEATHER_LAYOUT_KEY: Record<WidgetSize, string> = {
  small: 'current',
  medium: 'forecast-split',
  large: 'forecast-stacked',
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

const WEATHER_STATE_COPY = widgetStateCopy({
  empty: 'No weather data yet',
  error: 'Unable to load weather',
  loading: 'Loading weather',
})

export interface WeatherViewProps extends WidgetStateProps {
  /** Null while the host is loading or after a failed fetch. */
  data: WeatherData | null
  size: WidgetSize
}

/**
 * Loading and error used to live in each host's wrapper, which branched before
 * mounting this view and rendered its own card shell. That put the same states
 * in two hosts with different copy and type styles, and hid them from the
 * Storybook audit entirely. They belong to the widget.
 */
export const WeatherView = memo(({ data, error, isLoading, onRetry, size }: WeatherViewProps) => {
  const feedbackState = resolveWidgetFeedbackState({ error, isEmpty: !data, isLoading })

  if (feedbackState === 'loading') {
    return (
      <WidgetSkeleton
        label="Loading weather"
        face={getWidgetSkeletonFace('weather')}
        shapes={getWidgetSkeletonShapes('weather', size)}
        size={size}
      />
    )
  }

  if (feedbackState || !data) {
    return (
      <WidgetHostedShell
        contentClassName="min-h-0 flex-1 p-0"
        contentKey={feedbackState ?? 'empty'}
        data-widget-kind="weather"
        data-widget-size={size}
        size={size}
      >
        <WidgetStateFeedback
          copy={WEATHER_STATE_COPY(feedbackState ?? 'empty', error)}
          onRetry={onRetry}
          size={size}
          state={feedbackState ?? 'empty'}
        />
      </WidgetHostedShell>
    )
  }

  return <WeatherHostedView data={data} size={size} />
})

WeatherView.displayName = 'WeatherView'
