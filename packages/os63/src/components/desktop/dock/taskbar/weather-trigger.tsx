import { type IconName, Icons } from '@atom63/icons/icons'
import { useWeather, type WeatherIconDescriptor, WeatherMiniView } from '@os63/widgets/weather'
import { useCallback } from 'react'

function WeatherIcon({ name }: { name: WeatherIconDescriptor['name'] }) {
  const IconComponent = Icons[name as IconName]
  return IconComponent ? <IconComponent aria-hidden className="size-full" /> : null
}

export function TaskbarWeatherWidgetTrigger({
  isOpen,
  onClick,
}: {
  isOpen?: boolean
  onClick?: () => void
}) {
  const renderIcon = useCallback(
    (icon: WeatherIconDescriptor) => <WeatherIcon name={icon.name} />,
    []
  )
  const { data, isLoading } = useWeather({ renderIcon })
  const ariaLabel = data
    ? `${data.current.temp} degrees, ${data.current.condition}. Open widgets`
    : 'Open widgets'

  return (
    <button
      aria-label={ariaLabel}
      aria-pressed={isOpen}
      className="focus-visible:outline-primary inline-flex h-[var(--os-launcher-item-size,2.5rem)] min-w-28 shrink-0 items-center gap-2 rounded-md px-2 text-start transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-solid md:min-w-36 md:px-2.5"
      data-active={isOpen ? '' : undefined}
      data-launcher-item-grouping="system"
      data-launcher-variant="taskbar"
      data-slot="os-launcher-widgets"
      data-taskbar-weather-trigger=""
      onClick={onClick}
      type="button"
    >
      {isLoading || !data ? (
        <>
          <span className="flex size-7 shrink-0 items-center justify-center">
            <Icons.spinner aria-hidden className="text-muted-foreground size-4 animate-spin" />
          </span>
          <span className="min-w-0">
            <span className="text-foreground block truncate text-xs leading-4 font-medium">—°</span>
            <span className="text-muted-foreground block truncate text-xs leading-4">Weather</span>
          </span>
        </>
      ) : (
        <WeatherMiniView current={data.current} unit={data.unit} />
      )}
    </button>
  )
}
