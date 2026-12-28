import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { weatherFixtureData } from '../fixtures'
import { WidgetSurface } from '@atom63/ui-react/widgets/primitives'
import { normalizeOpenMeteoWeather } from './data'
import { WeatherContent, WeatherView } from './weather-view'

describe('WeatherContent', () => {
  it('puts the semantic condition tone on the outer widget surface', () => {
    const { container } = render(<WeatherView data={weatherFixtureData} size="small" />)
    const surface = container.querySelector('[data-widget-kind="weather"]')

    expect(surface).toHaveAttribute('data-weather-tone', 'clear-day')
    expect(surface).not.toHaveClass(weatherFixtureData.gradient)
  })

  it('renders only current-conditions slot when surface size is small', () => {
    const { container } = render(
      <WidgetSurface size="small">
        <WeatherContent data={weatherFixtureData} />
      </WidgetSurface>
    )

    expect(container.querySelector('[data-slot="weather-current"]')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="weather-forecast"]')).not.toBeInTheDocument()
    expect(container.querySelector('[data-slot="weather-divider"]')).not.toBeInTheDocument()
    expect(container.querySelector('[data-slot="weather-temp-button"]')).toHaveClass(
      'before:min-h-[var(--widget-interaction-target)]'
    )
  })

  it('adds the next hours at 2×1', () => {
    const { container } = render(
      <WidgetSurface size="medium">
        <WeatherContent data={weatherFixtureData} />
      </WidgetSurface>
    )

    expect(container.querySelector('[data-slot="weather-current"]')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-slot="weather-hour"]')).toHaveLength(6)
    expect(container.querySelector('[data-slot="weather-forecast"]')).not.toBeInTheDocument()
  })

  it('adds the coming days as well at 2×2', () => {
    const { container } = render(
      <WidgetSurface size="large">
        <WeatherContent data={weatherFixtureData} />
      </WidgetSurface>
    )

    expect(container.querySelectorAll('[data-slot="weather-hour"]')).toHaveLength(6)
    expect(container.querySelectorAll('[data-slot="weather-forecast-row"]')).toHaveLength(
      weatherFixtureData.forecast.length
    )
  })
})

describe('WeatherView without a new reading', () => {
  it('keeps the last reading up while the next one loads', () => {
    render(<WeatherView data={weatherFixtureData} isLoading size="small" />)
    expect(screen.getByText('72°')).toBeInTheDocument()
  })

  it('names the city and offers one quiet retry when there is none', () => {
    const onRetry = vi.fn()
    render(<WeatherView data={null} location="Tokyo" onRetry={onRetry} size="small" />)
    expect(screen.getByText('Tokyo')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Weather unavailable')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})

describe('hourly forecast', () => {
  const time = (hour: number) => `2026-06-14T${String(hour).padStart(2, '0')}:00`

  it('starts at the current hour and keeps the current temperature for it', () => {
    const data = normalizeOpenMeteoWeather({
      data: {
        current: { time: '2026-06-14T11:15', temperature_2m: 70, weather_code: 0, is_day: 1 },
        daily: {
          time: ['2026-06-14'],
          weather_code: [0],
          temperature_2m_max: [80],
          temperature_2m_min: [60],
        },
        hourly: {
          time: Array.from({ length: 24 }, (_, hour) => time(hour)),
          weather_code: Array.from({ length: 24 }, () => 0),
          is_day: Array.from({ length: 24 }, () => 1),
          temperature_2m: Array.from({ length: 24 }, (_, hour) => hour),
        },
      },
      location: 'Tokyo',
      onToggleUnit: () => undefined,
      renderIcon: () => null,
      unit: 'F',
    })
    expect(data?.hourly.map(({ hour, temp }) => `${hour} ${temp}`)).toEqual([
      'Now 70',
      '12PM 12',
      '1PM 13',
      '2PM 14',
      '3PM 15',
      '4PM 16',
    ])
  })
})
