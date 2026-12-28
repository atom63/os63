import type { ReactNode } from 'react'

export interface WeatherCurrent {
  temp: number
  condition: string
  icon: ReactNode
  high: number
  low: number
}

export interface WeatherHour {
  /** `Now`, then `3PM`. */
  hour: string
  icon: ReactNode
  temp: number
}

export interface WeatherForecastDay {
  day: string
  condition: string
  icon: ReactNode
  high: number
  low: number
}

export type WeatherTone =
  | 'clear-day'
  | 'clear-night'
  | 'fog'
  | 'overcast'
  | 'partly-cloudy-day'
  | 'partly-cloudy-night'
  | 'rain'
  | 'snow'
  | 'storm'

export interface WeatherData {
  current: WeatherCurrent
  forecast: WeatherForecastDay[]
  /** The next six hours, the current one first. Empty when the source has no hourly reading. */
  hourly: WeatherHour[]
  location: string
  /** Semantic condition used by the weather material contract. */
  tone?: WeatherTone
  /** @deprecated Retained for consumers that still inspect the legacy Tailwind gradient. */
  gradient: string
  unit: 'F' | 'C'
  onToggleUnit: () => void
}
