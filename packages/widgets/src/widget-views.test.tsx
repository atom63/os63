import type { WidgetSize } from '@atom63/ui-react/widgets'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import {
  LocalTimeView,
  LocationView,
  StickyNoteView,
  WeatherView,
  localTimeFixtureData,
  stickyNoteFixtureData,
  weatherFixtureData,
} from './index'

const widgetSizes: WidgetSize[] = ['small', 'medium', 'large']

describe('@os63/widgets views', () => {
  it('renders weather, clock and note with stable slots', () => {
    const { container } = render(
      <div>
        <WeatherView data={weatherFixtureData} size="medium" />
        <LocalTimeView data={localTimeFixtureData} size="medium" />
        <StickyNoteView data={stickyNoteFixtureData} size="medium" />
      </div>
    )

    expect(screen.getByText('Los Angeles')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-slot="weather-forecast-row"]')).toHaveLength(
      weatherFixtureData.forecast.length
    )
    expect(container.querySelector('[data-slot="local-time-view"]')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Sketch the package boundary')).toBeInTheDocument()
  })

  it('renders every widget at every size', () => {
    for (const size of widgetSizes) {
      const { container, unmount } = render(
        <div>
          <WeatherView data={weatherFixtureData} size={size} />
          <LocalTimeView data={localTimeFixtureData} size={size} />
          <StickyNoteView data={stickyNoteFixtureData} size={size} />
          <LocationView
            data={weatherFixtureData}
            place="Los Angeles"
            size={size}
            timeZone="America/Los_Angeles"
            zoneLabel="PT"
          />
        </div>
      )

      expect(container.querySelectorAll('[data-slot="widget-card"]').length).toBeGreaterThan(0)
      unmount()
    }
  })
})
