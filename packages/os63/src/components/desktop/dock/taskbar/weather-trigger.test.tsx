import { resetWeatherClientForTests } from '@os63/widgets/weather'
import { render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../../../provider'
import { TaskbarWeatherWidgetTrigger } from './weather-trigger'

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

describe('TaskbarWeatherWidgetTrigger', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    resetWeatherClientForTests()
  })

  it('renders live weather summary and opens widgets on click', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => mockWeatherResponse,
      })
    )

    const onClick = vi.fn()

    render(
      <Os63Provider apps={[]}>
        <TaskbarWeatherWidgetTrigger onClick={onClick} />
      </Os63Provider>
    )

    await waitFor(() => {
      expect(screen.getByText('72°')).toBeInTheDocument()
    })

    expect(screen.getByText('Partly Cloudy')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: '72 degrees, Partly Cloudy. Open widgets' })
    ).toHaveAttribute('data-slot', 'os-launcher-widgets')

    screen.getByRole('button', { name: '72 degrees, Partly Cloudy. Open widgets' }).click()
    expect(onClick).toHaveBeenCalledOnce()
  })
})
