import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { weatherFixtureData } from '../fixtures'
import { WidgetSurface } from '@atom63/ui-react/widgets/primitives'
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

  it('renders current + divider + forecast when surface size is medium', () => {
    const { container } = render(
      <WidgetSurface size="medium">
        <WeatherContent data={weatherFixtureData} />
      </WidgetSurface>
    )

    expect(container.querySelector('[data-slot="weather-current"]')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="weather-forecast"]')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="weather-divider"]')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-slot="weather-forecast-row"]')).toHaveLength(
      weatherFixtureData.forecast.length
    )
  })

  it('shows conditions AND forecast at 2×2, stacked rather than split', () => {
    // The 2×2 used to reuse the 2×1's side-by-side, which in a square left the
    // conditions marooned in a tall left column and the forecast in a tall right
    // one. It must show what both smaller sizes show, one above the other.
    const { container } = render(
      <WidgetSurface size="large">
        <WeatherContent data={weatherFixtureData} />
      </WidgetSurface>
    )

    expect(container.querySelector('[data-slot="weather-current"]')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="weather-forecast"]')).toBeInTheDocument()
    // A horizontal rule between two stacked bands, not a vertical one between columns.
    expect(container.querySelector('[data-slot="weather-divider"]')).toHaveClass('h-px')
    expect(container.querySelector('[data-slot="weather-divider"]')).not.toHaveClass('w-px')
  })
})
