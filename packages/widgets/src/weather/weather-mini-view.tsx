import { memo } from 'react'
import { cn } from '../utils'
import type { WeatherUnit } from './data'
import type { WeatherCurrent } from './types'

/**
 * Weather in two lines for a bar, such as the taskbar. It sits outside a widget, so it takes fixed
 * text steps (32px for both lines, inside a 40px bar item): widget type scales with `--widget-u`, which
 * only a widget sets, and falls back to its full 17/15px design size anywhere else.
 */
export const WeatherMiniView = memo(
  ({
    className,
    conditionClassName,
    current,
    iconClassName,
    showUnit = false,
    tempClassName,
    unit,
  }: {
    className?: string
    conditionClassName?: string
    current: WeatherCurrent
    iconClassName?: string
    showUnit?: boolean
    tempClassName?: string
    unit: WeatherUnit
  }) => (
    <div
      className={cn('inline-flex min-w-0 items-center gap-2', className)}
      data-slot="weather-mini"
    >
      <div
        className={cn(
          // A cloud is white, and so is a light bar: the shade around it draws its edge.
          'flex size-7 shrink-0 items-center justify-center text-(--a63-text-accent) [filter:drop-shadow(0_0_1px_var(--a63-text-tertiary))]',
          iconClassName
        )}
        data-slot="weather-mini-icon"
      >
        {current.icon}
      </div>
      <div className="min-w-0" data-slot="weather-mini-text">
        <span
          className={cn(
            'text-foreground block truncate text-xs leading-4 font-medium',
            tempClassName
          )}
          data-slot="weather-mini-temp"
        >
          {current.temp}°{showUnit ? unit : ''}
        </span>
        <span
          className={cn(
            'text-muted-foreground block truncate text-xs leading-4',
            conditionClassName
          )}
          data-slot="weather-mini-condition"
        >
          {current.condition}
        </span>
      </div>
    </div>
  )
)

WeatherMiniView.displayName = 'WeatherMiniView'
