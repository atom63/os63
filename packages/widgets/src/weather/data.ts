import type { ReactNode } from 'react'
import type { WeatherData, WeatherHour, WeatherTone } from './types'

export type WeatherUnit = WeatherData['unit']

export interface OpenMeteoWeatherResponse {
  current: {
    time: string
    temperature_2m: number
    weather_code: number
    is_day: number
  }
  daily: {
    time: string[]
    weather_code: number[]
    temperature_2m_max: number[]
    temperature_2m_min: number[]
  }
  hourly?: {
    time: string[]
    weather_code: number[]
    is_day?: number[]
    temperature_2m?: number[]
  }
}

export interface WeatherIconDescriptor {
  name: string
  label: string
}

interface WeatherCodeInfo {
  icon: string
  nightIcon?: string
  label: string
}

const WEATHER_CODES: Record<number, WeatherCodeInfo> = {
  0: {
    icon: 'weatherClearDay',
    nightIcon: 'weatherClearNight',
    label: 'Clear',
  },
  1: {
    icon: 'weatherClearDay',
    nightIcon: 'weatherClearNight',
    label: 'Mostly Clear',
  },
  2: {
    icon: 'weatherPartlyCloudyDay',
    nightIcon: 'weatherPartlyCloudyNight',
    label: 'Partly Cloudy',
  },
  3: { icon: 'weatherCloudy', label: 'Overcast' },
  45: { icon: 'weatherFog', label: 'Fog' },
  48: { icon: 'weatherFog', label: 'Rime Fog' },
  51: { icon: 'weatherDrizzle', label: 'Light Drizzle' },
  53: { icon: 'weatherDrizzle', label: 'Drizzle' },
  55: { icon: 'weatherDrizzle', label: 'Dense Drizzle' },
  61: { icon: 'weatherRain', label: 'Light Rain' },
  63: { icon: 'weatherRain', label: 'Rain' },
  65: { icon: 'weatherRain', label: 'Heavy Rain' },
  71: { icon: 'weatherSnow', label: 'Light Snow' },
  73: { icon: 'weatherSnow', label: 'Snow' },
  75: { icon: 'weatherSnow', label: 'Heavy Snow' },
  77: { icon: 'weatherSnow', label: 'Snow Grains' },
  80: { icon: 'weatherRain', label: 'Light Showers' },
  81: { icon: 'weatherRain', label: 'Showers' },
  82: { icon: 'weatherRain', label: 'Heavy Showers' },
  85: { icon: 'weatherSnow', label: 'Light Snow Showers' },
  86: { icon: 'weatherSnow', label: 'Snow Showers' },
  95: { icon: 'weatherThunder', label: 'Thunderstorm' },
  96: { icon: 'weatherThunder', label: 'Thunderstorm w/ Hail' },
  99: { icon: 'weatherThunder', label: 'Thunderstorm w/ Heavy Hail' },
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

export function getWeatherInfo(code: number, isDay = true): WeatherIconDescriptor {
  const info = WEATHER_CODES[code] ?? WEATHER_CODES[0]
  const name = !isDay && info.nightIcon ? info.nightIcon : info.icon
  return { name, label: info.label }
}

export function getWeatherGradient(code: number, isDay: boolean): string {
  if (code <= 1) {
    return isDay
      ? 'bg-gradient-to-br from-[color-mix(in_oklch,var(--a63-category-sky)_80%,var(--a63-on-media-foreground))] to-category-blue'
      : 'bg-gradient-to-br from-[color-mix(in_oklch,var(--a63-category-indigo)_40%,var(--a63-media-stage))] to-[color-mix(in_oklch,var(--a63-category-slate)_40%,var(--a63-media-stage))]'
  }
  if (code === 2) {
    return isDay
      ? 'bg-gradient-to-br from-[color-mix(in_oklch,var(--a63-category-sky)_60%,var(--a63-on-media-foreground))] to-[color-mix(in_oklch,var(--a63-category-blue)_80%,var(--a63-on-media-foreground))]'
      : 'bg-gradient-to-br from-[color-mix(in_oklch,var(--a63-category-indigo)_55%,var(--a63-media-stage))] to-[color-mix(in_oklch,var(--a63-category-slate)_55%,var(--a63-media-stage))]'
  }
  if (code === 3)
    return 'bg-gradient-to-br from-[color-mix(in_oklch,var(--a63-category-slate)_80%,var(--a63-on-media-foreground))] to-category-slate'
  if (code === 45 || code === 48)
    return 'bg-gradient-to-br from-[color-mix(in_oklch,var(--a63-category-gray)_80%,var(--a63-on-media-foreground))] to-category-gray'
  if (code >= 95)
    return 'bg-gradient-to-br from-[color-mix(in_oklch,var(--a63-category-slate)_85%,var(--a63-media-stage))] to-[color-mix(in_oklch,var(--a63-category-slate)_55%,var(--a63-media-stage))]'
  if (code >= 51 && code <= 82)
    return 'bg-gradient-to-br from-category-slate to-[color-mix(in_oklch,var(--a63-category-blue)_85%,var(--a63-media-stage))]'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
    return 'bg-gradient-to-br from-[color-mix(in_oklch,var(--a63-category-slate)_60%,var(--a63-on-media-foreground))] to-[color-mix(in_oklch,var(--a63-category-blue)_60%,var(--a63-on-media-foreground))]'
  }
  return 'bg-gradient-to-br from-[color-mix(in_oklch,var(--a63-category-sky)_80%,var(--a63-on-media-foreground))] to-category-blue'
}

export function getWeatherTone(code: number, isDay: boolean): WeatherTone {
  if (code <= 1) return isDay ? 'clear-day' : 'clear-night'
  if (code === 2) return isDay ? 'partly-cloudy-day' : 'partly-cloudy-night'
  if (code === 3) return 'overcast'
  if (code === 45 || code === 48) return 'fog'
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow'
  if (code >= 95) return 'storm'
  if (code >= 51 && code <= 82) return 'rain'
  return isDay ? 'clear-day' : 'clear-night'
}

export function toWeatherUnit(fahrenheit: number, unit: WeatherUnit): number {
  return unit === 'C' ? Math.round((fahrenheit - 32) * (5 / 9)) : Math.round(fahrenheit)
}

export function resolveCurrentWeatherCode(data: OpenMeteoWeatherResponse): number {
  const currentHour = data.current.time.slice(0, 13)
  const hourlyIndex = data.hourly?.time.findIndex(time => time.startsWith(currentHour)) ?? -1
  return hourlyIndex === -1
    ? data.current.weather_code
    : (data.hourly?.weather_code[hourlyIndex] ?? data.current.weather_code)
}

export function getWeatherDayName(dateString: string, index: number): string {
  if (index === 0) return 'Today'
  const date = new Date(`${dateString}T12:00:00`)
  return DAY_NAMES[date.getDay()]
}

const HOURS_SHOWN = 6

/** `2026-06-14T15:00` as `3PM`. */
export function getWeatherHourName(time: string): string {
  const hour = Number(time.slice(11, 13))
  return `${hour % 12 || 12}${hour < 12 ? 'AM' : 'PM'}`
}

function getHourly(
  { current, hourly }: OpenMeteoWeatherResponse,
  unit: WeatherUnit,
  renderIcon: (icon: WeatherIconDescriptor) => ReactNode
): WeatherHour[] {
  const temperatures = hourly?.temperature_2m
  if (!hourly || !temperatures) return []
  const start = hourly.time.findIndex(time => time.startsWith(current.time.slice(0, 13)))
  if (start === -1) return []

  return hourly.time.slice(start, start + HOURS_SHOWN).map((time, offset) => {
    const index = start + offset
    const temperature = offset === 0 ? current.temperature_2m : temperatures[index]
    return {
      hour: offset === 0 ? 'Now' : getWeatherHourName(time),
      icon: renderIcon(
        getWeatherInfo(
          hourly.weather_code[index] ?? current.weather_code,
          (hourly.is_day?.[index] ?? 1) === 1
        )
      ),
      temp: toWeatherUnit(temperature ?? current.temperature_2m, unit),
    }
  })
}

export function normalizeOpenMeteoWeather({
  data,
  location,
  onToggleUnit,
  renderIcon,
  unit,
}: {
  data: OpenMeteoWeatherResponse | null | undefined
  location: string
  onToggleUnit: () => void
  renderIcon: (icon: WeatherIconDescriptor) => ReactNode
  unit: WeatherUnit
}): WeatherData | null {
  if (!data?.current || !data.daily) return null

  const code = resolveCurrentWeatherCode(data)
  const isDay = data.current.is_day === 1
  const current = getWeatherInfo(code, isDay)

  return {
    location,
    unit,
    gradient: getWeatherGradient(code, isDay),
    tone: getWeatherTone(code, isDay),
    onToggleUnit,
    current: {
      temp: toWeatherUnit(data.current.temperature_2m, unit),
      condition: current.label,
      icon: renderIcon(current),
      high: toWeatherUnit(data.daily.temperature_2m_max[0] ?? data.current.temperature_2m, unit),
      low: toWeatherUnit(data.daily.temperature_2m_min[0] ?? data.current.temperature_2m, unit),
    },
    hourly: getHourly(data, unit, renderIcon),
    forecast: data.daily.time.slice(1, 6).map((date, offset) => {
      const index = offset + 1
      const forecast = getWeatherInfo(data.daily.weather_code[index] ?? data.current.weather_code)
      return {
        day: getWeatherDayName(date, index),
        condition: forecast.label,
        icon: renderIcon(forecast),
        high: toWeatherUnit(
          data.daily.temperature_2m_max[index] ?? data.current.temperature_2m,
          unit
        ),
        low: toWeatherUnit(
          data.daily.temperature_2m_min[index] ?? data.current.temperature_2m,
          unit
        ),
      }
    }),
  }
}
