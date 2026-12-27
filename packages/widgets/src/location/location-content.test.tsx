import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { WidgetSurface } from '@atom63/ui-react/widgets/primitives'
import type { WidgetSize } from '@atom63/ui-react/widgets'
import type { WeatherData } from '../weather/types'
import { LocationContent } from './location-view'
import type { LocationData } from './types'
import { ZonedClock } from './zoned-clock'

const weather: WeatherData = {
  current: { condition: 'Clear', high: 78, icon: null, low: 65, temp: 72 },
  forecast: [],
  gradient:
    'bg-linear-to-br from-[color-mix(in_oklch,var(--a63-category-sky)_80%,var(--a63-on-media-foreground))] to-category-blue',
  location: 'Irvine',
  onToggleUnit: () => undefined,
  tone: 'clear-day',
  unit: 'F',
}

const place: LocationData = {
  data: weather,
  place: 'Irvine',
  timeZone: 'America/Los_Angeles',
  zoneLabel: 'PT',
}

function renderAt(size: WidgetSize, props: Partial<LocationData> = {}) {
  return render(
    <WidgetSurface size={size}>
      <LocationContent {...place} {...props} />
    </WidgetSurface>
  )
}

describe('LocationContent', () => {
  it('leads with the place at every size, with the conditions and the clock under it', () => {
    for (const size of ['small', 'medium', 'large'] as const) {
      const { container, unmount } = renderAt(size)
      // The place is the heading — the subject of the tile, not a caption on a
      // weather reading.
      expect(screen.getByRole('heading', { name: 'Irvine' })).toBeInTheDocument()
      expect(screen.getByText('72')).toBeInTheDocument()
      expect(screen.getByText('Clear')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /Temperature 72 degrees F/ })).toHaveClass(
        'before:min-h-[var(--widget-interaction-target)]'
      )
      expect(container.querySelector('[data-slot="zoned-clock"]')).toBeInTheDocument()
      unmount()
    }
  })

  it('splits into columns only at 2×1 — the two square sizes stack', () => {
    // The split is not a "bigger = more columns" rule. It exists because a wide,
    // SHORT box cannot stack two readings without squashing both. 1×1 and 2×2
    // are square, so they stack and simply get more room. Reusing 2×1's split at
    // 2×2 left the clock clipped and a column of dead space.
    const layout = (size: WidgetSize) =>
      renderAt(size).container.querySelector('[data-slot="location-content"]')?.className ?? ''

    expect(layout('small')).toContain('flex-col')
    expect(layout('medium')).toContain('flex-row')
    expect(layout('large')).toContain('flex-col')
    expect(layout('large')).not.toContain('flex-row')
  })

  it('gives the 2×1 right half to the forecast when aside="forecast", and keeps the clock elsewhere', () => {
    const forecast = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map(day => ({
      condition: 'Clear',
      day,
      high: 70,
      icon: null,
      low: 60,
    }))
    const withForecast = { aside: 'forecast' as const, data: { ...weather, forecast } }

    const medium = renderAt('medium', withForecast)
    expect(medium.container.querySelector('[data-slot="zoned-clock"]')).not.toBeInTheDocument()
    expect(medium.container.querySelectorAll('[data-slot="weather-forecast-row"]')).toHaveLength(5)
    expect(screen.getByRole('heading', { name: 'Irvine' })).toBeInTheDocument()
    medium.unmount()

    for (const size of ['small', 'large'] as const) {
      const { container, unmount } = renderAt(size, withForecast)
      expect(container.querySelector('[data-slot="zoned-clock"]')).toBeInTheDocument()
      unmount()
    }
  })

  it('shows a retry affordance instead of conditions when the fetch failed', () => {
    const onRetry = vi.fn()
    renderAt('small', { data: null, error: new Error('offline'), onRetry })
    expect(screen.getByText('Unable to load weather')).toBeInTheDocument()
    screen.getByRole('button', { name: 'Try again' }).click()
    expect(onRetry).toHaveBeenCalledOnce()
    // The place still reads even with no data — the tile is about the place.
    expect(screen.getByRole('heading', { name: 'Irvine' })).toBeInTheDocument()
  })

  it('holds the loading placeholder rather than the error state while fetching', () => {
    renderAt('small', { data: null, isLoading: true })
    expect(screen.queryByText('Unable to load weather')).not.toBeInTheDocument()
    expect(screen.queryByText('72')).not.toBeInTheDocument()
  })

  it('authors its spacing in the design unit, not fixed Tailwind padding', () => {
    // The body has to survive both hosts: atom63.io's fluid column and os63's
    // fixed 188px cell. Fixed padding would not scale with either.
    // The inset classes (`widgetInsetClass`) compute it from `--widget-u`.
    const { container } = renderAt('small')
    const body = container.querySelector('[data-slot="location-content"]')
    expect(body?.className).toContain('a63-WidgetInset')
  })
})

describe('ZonedClock', () => {
  // A fixed instant, never wall-clock output: 2026-08-03T20:04:05Z is
  // 13:04:05 in Los Angeles and 05:04:05 the next day in Tokyo.
  const instant = new Date('2026-08-03T20:04:05Z')

  it('renders the time in the named zone, not the browser one', () => {
    render(<ZonedClock now={instant} timeZone="America/Los_Angeles" zoneLabel="PT" />)
    expect(screen.getByRole('timer')).toHaveAttribute('aria-label', '13:04:05 PT')
    expect(screen.getByText('Mon, Aug 3')).toBeInTheDocument()
    expect(screen.getByText('PT')).toBeInTheDocument()
  })

  it('follows the timeZone prop rather than a module-level formatter', () => {
    render(<ZonedClock now={instant} timeZone="Asia/Tokyo" zoneLabel="JST" />)
    expect(screen.getByRole('timer')).toHaveAttribute('aria-label', '05:04:05 JST')
    // Tokyo has already rolled over to the 4th at this instant.
    expect(screen.getByText('Tue, Aug 4')).toBeInTheDocument()
  })
})
