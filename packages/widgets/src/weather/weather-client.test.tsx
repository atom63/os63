import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { weatherFixtureData } from '../fixtures'
import { useWeather } from './use-weather'
import { WeatherMiniView } from './weather-mini-view'
import { resetWeatherClientForTests } from './weather-store'

const mockWeatherResponse = {
  current: {
    time: '2026-06-14T09:00',
    temperature_2m: 72,
    weather_code: 2,
    is_day: 1,
  },
  daily: {
    time: ['2026-06-14'],
    weather_code: [2],
    temperature_2m_max: [78],
    temperature_2m_min: [62],
  },
  hourly: {
    time: ['2026-06-14T09:00'],
    weather_code: [2],
  },
}

describe('weather client', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    resetWeatherClientForTests()
  })

  it('shares fetched weather state across subscribers', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockWeatherResponse,
      })
    )

    const { ensureWeatherClientData, getWeatherClientSnapshot } = await import('./weather-store')

    await ensureWeatherClientData()
    await ensureWeatherClientData()

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(getWeatherClientSnapshot().raw?.current.temperature_2m).toBe(72)
  })

  it('moves to another place and drops a reading still loading for the old one', async () => {
    const answers: Array<(temperature: number) => void> = []
    const fetchMock = vi.fn(
      (_url: string) =>
        new Promise(resolve => {
          answers.push(temperature =>
            resolve({
              ok: true,
              json: async () => ({
                ...mockWeatherResponse,
                current: { ...mockWeatherResponse.current, temperature_2m: temperature },
              }),
            })
          )
        })
    )
    vi.stubGlobal('fetch', fetchMock)
    const { ensureWeatherClientData, getWeatherClientSnapshot, setWeatherLocation } =
      await import('./weather-store')

    const seattle = ensureWeatherClientData()
    setWeatherLocation({
      label: 'Tokyo',
      latitude: 35.68,
      longitude: 139.69,
      timeZone: 'Asia/Tokyo',
    })
    const tokyo = ensureWeatherClientData()
    answers[1]?.(60)
    await tokyo
    answers[0]?.(40)
    await seattle

    expect(fetchMock.mock.calls[0]?.[0]).toContain('latitude=47.6062')
    expect(fetchMock.mock.calls[1]?.[0]).toContain('latitude=35.68')
    expect(getWeatherClientSnapshot()).toMatchObject({
      location: { label: 'Tokyo' },
      raw: { current: { temperature_2m: 60 } },
      status: 'ready',
    })
  })

  it('remembers the fetched weather tone for the next skeleton', async () => {
    localStorage.clear()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => mockWeatherResponse })
    )
    const { ensureWeatherClientData } = await import('./weather-store')
    const { readLastWeatherTone } = await import('./last-tone')

    expect(readLastWeatherTone()).toBe('overcast')
    await ensureWeatherClientData()
    expect(readLastWeatherTone()).toBe('partly-cloudy-day')
    localStorage.clear()
  })

  it('keeps temperature units local to each widget instance', () => {
    // useWeather mounts the shared client, which fetches on first subscribe.
    // Without a stub the probe waits on a real network call and this test
    // times out under a loaded pre-push.
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockWeatherResponse,
      })
    )

    function UnitProbe({ label }: { label: string }) {
      const { toggleUnit, unit } = useWeather({ renderIcon: () => null })
      return (
        <button aria-label={label} onClick={toggleUnit} type="button">
          {unit}
        </button>
      )
    }

    render(
      <>
        <UnitProbe label="Location unit" />
        <UnitProbe label="Weather unit" />
      </>
    )

    fireEvent.click(screen.getByRole('button', { name: 'Location unit' }))

    expect(screen.getByRole('button', { name: 'Location unit' })).toHaveTextContent('C')
    expect(screen.getByRole('button', { name: 'Weather unit' })).toHaveTextContent('F')
  })
})

describe('WeatherMiniView', () => {
  it('renders icon, temperature, and condition slots', () => {
    render(<WeatherMiniView current={weatherFixtureData.current} unit="F" />)

    expect(screen.getByText('72°')).toBeInTheDocument()
    expect(screen.getByText('Clear')).toBeInTheDocument()
    expect(document.querySelector('[data-slot="weather-mini-icon"]')).toBeTruthy()
    expect(document.querySelector('[data-slot="weather-mini-temp"]')).toBeTruthy()
    expect(document.querySelector('[data-slot="weather-mini-condition"]')).toBeTruthy()
  })

  // `--widget-u` is unset outside a widget, so widget type drew 17/15px lines, 48px tall, in the
  // taskbar's 40px item.
  it('does not use widget type, which only scales inside a widget', () => {
    const { container } = render(<WeatherMiniView current={weatherFixtureData.current} unit="F" />)

    expect(container.querySelector('[class*="a63-WidgetType"]')).toBeNull()
  })
})
