import type { OpenMeteoWeatherResponse } from './data'

export interface WeatherLocation {
  /** Name shown on the widget, e.g. `Seattle, WA`. */
  label: string
  latitude: number
  longitude: number
  /** IANA zone the forecast days follow, e.g. `America/Los_Angeles`. */
  timeZone: string
}

export const WEATHER_LOCATION_SEATTLE: WeatherLocation = {
  label: 'Seattle, WA',
  latitude: 47.6062,
  longitude: -122.3321,
  timeZone: 'America/Los_Angeles',
}

export function getOpenMeteoForecastUrl({
  latitude,
  longitude,
  timeZone,
}: WeatherLocation): string {
  return `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code,is_day&hourly=weather_code,temperature_2m,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min&temperature_unit=fahrenheit&timezone=${timeZone}&forecast_days=6`
}

export async function fetchOpenMeteoWeather(
  location: WeatherLocation
): Promise<OpenMeteoWeatherResponse> {
  const response = await fetch(getOpenMeteoForecastUrl(location))
  if (!response.ok) {
    throw new Error('Failed to fetch weather data')
  }

  return response.json() as Promise<OpenMeteoWeatherResponse>
}
