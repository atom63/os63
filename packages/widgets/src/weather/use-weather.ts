import { type ReactNode, useCallback, useMemo, useState } from 'react'
import { normalizeOpenMeteoWeather, type WeatherIconDescriptor, type WeatherUnit } from './data'
import type { WeatherData } from './types'
import { ensureWeatherClientData, useWeatherClient } from './weather-store'

// The store's refetch is async and identity-unstable; widgets bind retry to a
// click handler, so expose one stable void-returning callback instead.
const refetchWeather = () => {
  void ensureWeatherClientData(true)
}

interface UseWeatherOptions {
  normalizeWeather?: typeof normalizeOpenMeteoWeather
  renderIcon: (icon: WeatherIconDescriptor) => ReactNode
}

export function useWeather({
  normalizeWeather = normalizeOpenMeteoWeather,
  renderIcon,
}: UseWeatherOptions) {
  const { error, location, raw, status } = useWeatherClient()
  const [unit, setUnit] = useState<WeatherUnit>('F')
  const toggleUnit = useCallback(() => {
    setUnit(currentUnit => (currentUnit === 'F' ? 'C' : 'F'))
  }, [])

  // The label comes from the store with the reading, so it can never name a
  // place other than the one fetched. Change both with `setWeatherLocation`.
  const data = useMemo(
    () =>
      normalizeWeather({
        data: raw,
        location: location.label,
        onToggleUnit: toggleUnit,
        renderIcon,
        unit,
      }),
    [location, normalizeWeather, raw, renderIcon, toggleUnit, unit]
  )

  return {
    data,
    error,
    isLoading: status === 'idle' || status === 'loading',
    location: location.label,
    // Surfaced so hosts can hand `WeatherView` a retry without reaching into
    // the store themselves.
    refetch: refetchWeather,
    toggleUnit,
    unit,
  } satisfies {
    data: WeatherData | null
    error: Error | null
    isLoading: boolean
    location: string
    refetch: () => void
    toggleUnit: () => void
    unit: WeatherData['unit']
  }
}
