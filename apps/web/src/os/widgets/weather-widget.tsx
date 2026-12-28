import { type IconName, Icons } from '@atom63/icons/icons'
import {
  normalizeOpenMeteoWeather,
  useWeather,
  type WeatherIconDescriptor,
  WeatherView,
} from '@os63/widgets/weather'
import { memo, useCallback } from 'react'
import type { WidgetProps } from './types'

function WeatherIcon({ name }: { name: WeatherIconDescriptor['name'] }) {
  const IconComponent = Icons[name as IconName]
  return IconComponent ? <IconComponent aria-hidden className="size-full" /> : null
}

export const WeatherWidget = memo(({ size }: WidgetProps) => {
  const renderIcon = useCallback(
    (icon: WeatherIconDescriptor) => <WeatherIcon name={icon.name} />,
    []
  )
  const { data, isLoading, location, refetch } = useWeather({
    normalizeWeather: normalizeOpenMeteoWeather,
    renderIcon,
  })

  return (
    <WeatherView
      data={data}
      isLoading={isLoading}
      location={location}
      onRetry={refetch}
      size={size}
    />
  )
})

WeatherWidget.displayName = 'WeatherWidget'
