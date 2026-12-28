import { Icons } from '@atom63/icons/icons'
import type { LocalTimeData } from './local-time'
import type { StickyNoteData } from './sticky-note'
import type { WeatherData } from './weather'

export const widgetFixtureHandlers = {
  noop: () => undefined,
}

export const weatherFixtureData: WeatherData = {
  location: 'Los Angeles',
  gradient:
    'bg-gradient-to-br from-[color-mix(in_oklch,var(--a63-category-sky)_80%,var(--a63-on-media-foreground))] to-category-blue',
  tone: 'clear-day',
  unit: 'F',
  onToggleUnit: widgetFixtureHandlers.noop,
  current: {
    temp: 72,
    condition: 'Clear',
    icon: <Icons.weatherClearDay className="size-full" />,
    high: 78,
    low: 65,
  },
  hourly: [
    { hour: 'Now', icon: <Icons.weatherClearDay className="size-full" />, temp: 72 },
    { hour: '3PM', icon: <Icons.weatherClearDay className="size-full" />, temp: 74 },
    { hour: '4PM', icon: <Icons.weatherPartlyCloudyDay className="size-full" />, temp: 75 },
    { hour: '5PM', icon: <Icons.weatherPartlyCloudyDay className="size-full" />, temp: 73 },
    { hour: '6PM', icon: <Icons.weatherCloudy className="size-full" />, temp: 70 },
    { hour: '7PM', icon: <Icons.weatherClearNight className="size-full" />, temp: 68 },
  ],
  forecast: [
    {
      day: 'Tue',
      condition: 'Clear',
      icon: <Icons.weatherClearDay className="size-full" />,
      high: 80,
      low: 66,
    },
    {
      day: 'Wed',
      condition: 'Cloudy',
      icon: <Icons.weatherCloudy className="size-full" />,
      high: 74,
      low: 62,
    },
    {
      day: 'Thu',
      condition: 'Clear',
      icon: <Icons.weatherClearDay className="size-full" />,
      high: 76,
      low: 64,
    },
    {
      day: 'Fri',
      condition: 'Showers',
      icon: <Icons.weatherRain className="size-full" />,
      high: 73,
      low: 61,
    },
    {
      day: 'Sat',
      condition: 'Partly Cloudy',
      icon: <Icons.weatherPartlyCloudyDay className="size-full" />,
      high: 77,
      low: 63,
    },
  ],
}

export const localTimeFixtureData: LocalTimeData = {
  location: 'Los Angeles',
  cities: [
    { name: 'New York', timeZone: 'America/New_York' },
    { name: 'London', timeZone: 'Europe/London' },
    { name: 'Tokyo', timeZone: 'Asia/Tokyo' },
  ],
}

export const stickyNoteFixtureData: StickyNoteData = {
  content: 'Sketch the package boundary',
  onChange: widgetFixtureHandlers.noop,
}
