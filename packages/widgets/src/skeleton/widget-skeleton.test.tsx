import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { LocationView } from '../location'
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

  it("draws Location's clock as an opaque panel with its digits inside", () => {
    for (const size of ['small', 'medium', 'large'] as const) {
      const shapes = getWidgetSkeletonShapes('location', size)
      const { container, unmount } = render(<WidgetSkeleton shapes={shapes} size={size} />)
      const root = container.querySelector('[data-slot="widget-skeleton"]')
      const panels = shapes.filter(shape => shape.surface === 'panel')
      const inside = shapes.filter(shape => shape.surface === 'on-panel')

      expect(panels).toHaveLength(1)
      expect(inside).toHaveLength(4)
      for (const shape of inside) {
        const [p] = panels
        expect(shape.x).toBeGreaterThanOrEqual(p.x)
        expect(shape.y + shape.h).toBeLessThanOrEqual(p.y + p.h)
      }
      expect(root?.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(shapes.length - 1)
      unmount()
    }
  })

  it('stands in for the first data load of weather and location', () => {
    render(
      <div>
        <WeatherView data={null} isLoading size="small" />
        <LocationView
          data={null}
          isLoading
          place="Los Angeles"
          size="small"
          timeZone="America/Los_Angeles"
          zoneLabel="PT"
        />
      </div>
    )

    expect(screen.getAllByRole('status')).toHaveLength(2)
    expect(screen.getAllByText('Loading weather')).toHaveLength(2)
  })

  describe('faces', () => {
    afterEach(() => localStorage.clear())

    it('opens weather and location on overcast before any weather was seen', () => {
      for (const id of ['weather', 'location'] as const) {
        expect(getWidgetSkeletonFace(id)?.attributes).toEqual({
          'data-weather-tone': 'overcast',
          'data-widget-kind': id,
        })
      }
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

    it('gives the sticky note its paper face and leaves plain widgets alone', () => {
      expect(getWidgetSkeletonFace('sticky-note')?.className).toBeTruthy()
      expect(getWidgetSkeletonFace('local-time')).toBeUndefined()
    })
  })
})
