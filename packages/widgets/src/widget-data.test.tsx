import { describe, expect, it } from 'vitest'
import { normalizeOpenMeteoWeather } from './index'

describe('@os63/widgets data normalizers', () => {
  it('normalizes weather API data into stable view data', () => {
    const data = normalizeOpenMeteoWeather({
      location: 'Irvine',
      unit: 'C',
      onToggleUnit: () => undefined,
      renderIcon: icon => <span>{icon.name}</span>,
      data: {
        current: {
          time: '2026-06-14T12:00',
          temperature_2m: 77,
          weather_code: 0,
          is_day: 1,
        },
        hourly: {
          time: ['2026-06-14T12:00'],
          weather_code: [2],
        },
        daily: {
          time: [
            '2026-06-14',
            '2026-06-15',
            '2026-06-16',
            '2026-06-17',
            '2026-06-18',
            '2026-06-19',
          ],
          weather_code: [0, 1, 2, 3, 61, 95],
          temperature_2m_max: [80, 81, 79, 75, 72, 70],
          temperature_2m_min: [64, 65, 63, 61, 60, 59],
        },
      },
    })

    expect(data?.location).toBe('Irvine')
    expect(data?.current.temp).toBe(25)
    expect(data?.current.condition).toBe('Partly Cloudy')
    expect(data?.forecast).toHaveLength(5)
  })
})
