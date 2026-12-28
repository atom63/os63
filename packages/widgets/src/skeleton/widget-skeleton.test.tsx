import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { WeatherView } from '../weather'
import { rememberWeatherTone } from '../weather/last-tone'
import { widgetCatalog, type WidgetId } from '../widget-catalog'
import { getWidgetSkeletonFace } from './faces'
import { getWidgetSkeletonShapes, WIDGET_SKELETON_LAYOUTS } from './layouts'
import { WidgetSkeleton } from './widget-skeleton'

describe('widget skeletons', () => {
  it('gives every catalog widget a measured layout at every size it supports', () => {
    const missing = Object.entries(widgetCatalog).flatMap(([id, entry]) =>
      entry.supportedSizes
        .filter(size => !WIDGET_SKELETON_LAYOUTS[id as WidgetId]?.[size]?.length)
        .map(size => `${id}:${size}`)
    )
    expect(missing).toEqual([])
  })

  it('draws one static shape per layout entry and is hidden without a label', () => {
    const shapes = getWidgetSkeletonShapes('weather', 'small')
    const { container } = render(<WidgetSkeleton shapes={shapes} size="small" />)

    const root = container.querySelector('[data-slot="widget-skeleton"]')
    expect(root).toHaveAttribute('aria-hidden', 'true')
    expect(root?.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(shapes.length)
  })

  it('stands in for the first data load of weather', () => {
    render(<WeatherView data={null} isLoading size="small" />)

    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.getByText('Loading weather')).toBeInTheDocument()
  })

  describe('faces', () => {
    afterEach(() => localStorage.clear())

    it('opens weather on overcast before any weather was seen', () => {
      expect(getWidgetSkeletonFace('weather')?.attributes).toEqual({
        'data-weather-tone': 'overcast',
        'data-widget-kind': 'weather',
      })
    })

    it('opens weather on the last weather seen', () => {
      rememberWeatherTone('clear-day')
      const { container } = render(<WeatherView data={null} isLoading size="small" />)
      const face = container.querySelector('[data-slot="widget-skeleton"]')
      expect(face?.getAttribute('data-weather-tone')).toBe('clear-day')
      expect(face?.getAttribute('data-widget-kind')).toBe('weather')
    })

    it('ignores a stored tone it does not know', () => {
      localStorage.setItem('atom63:weather-tone', 'lava')
      expect(getWidgetSkeletonFace('weather')?.attributes?.['data-weather-tone']).toBe('overcast')
    })

    it('gives the sticky note its paper, the clock its dark ground, and leaves other widgets alone', () => {
      expect(getWidgetSkeletonFace('sticky-note')?.className).toBeTruthy()
      expect(getWidgetSkeletonFace('local-time')?.className).toBeTruthy()
      expect(getWidgetSkeletonFace('unknown' as never)).toBeUndefined()
    })
  })
})
