import { useCity } from '@/stores/location-store'
import { type IconName, Icons } from '@atom63/icons/icons'
import { LocationView } from '@os63/widgets/location'
import {
  normalizeOpenMeteoWeather,
  useWeather,
  type WeatherIconDescriptor,
} from '@os63/widgets/weather'
import { memo, useCallback } from 'react'
import type { WidgetProps } from './types'

function WeatherIcon({ name }: { name: WeatherIconDescriptor['name'] }) {
  const IconComponent = Icons[name as IconName]
  return IconComponent ? <IconComponent aria-hidden className="size-full" /> : null
}

/** `PST` where English names the zone, otherwise its offset: `GMT+9`. */
function getZoneLabel(timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'short',
  }).formatToParts(new Date())
  return parts.find(part => part.type === 'timeZoneName')?.value ?? ''
}

export const LocationWidget = memo(({ size }: WidgetProps) => {
  const city = useCity()
  const renderIcon = useCallback(
    (icon: WeatherIconDescriptor) => <WeatherIcon name={icon.name} />,
    []
  )
  const { data, error, isLoading, refetch } = useWeather({
    normalizeWeather: normalizeOpenMeteoWeather,
    renderIcon,
  })

  return (
    <LocationView
      data={data}
      error={error}
      isLoading={isLoading}
      onRetry={refetch}
      place={city.name}
      size={size}
      timeZone={city.timeZone}
      zoneLabel={getZoneLabel(city.timeZone)}
    />
  )
})

LocationWidget.displayName = 'LocationWidget'
