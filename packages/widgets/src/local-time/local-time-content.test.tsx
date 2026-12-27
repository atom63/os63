import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { localTimeFixtureData } from '../fixtures'
import { WidgetSurface } from '@atom63/ui-react/widgets/primitives'
import { LocalTimeContent } from './local-time-view'

describe('LocalTimeContent', () => {
  it('renders analog-clock slot when surface size is small', () => {
    const { container } = render(
      <WidgetSurface size="small">
        <LocalTimeContent data={localTimeFixtureData} />
      </WidgetSurface>
    )
    expect(container.querySelector('[data-slot="local-time-view"]')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="analog-clock"]')).toBeInTheDocument()
    // small view always shows the location label beneath the clock
    expect(container.textContent).toContain(localTimeFixtureData.location)
  })

  it('renders digital-clock slot when surface size is medium', () => {
    const { container } = render(
      <WidgetSurface size="medium">
        <LocalTimeContent data={localTimeFixtureData} />
      </WidgetSurface>
    )
    expect(container.querySelector('[data-slot="local-time-view"]')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="digital-clock"]')).toBeInTheDocument()
    // medium view does not render the location text in the content body
    expect(container.textContent).not.toContain(localTimeFixtureData.location)
  })

  it('renders digital-clock slot when surface size is large', () => {
    const { container } = render(
      <WidgetSurface size="large">
        <LocalTimeContent data={localTimeFixtureData} />
      </WidgetSurface>
    )
    expect(container.querySelector('[data-slot="local-time-view"]')).toBeInTheDocument()
    expect(container.querySelector('[data-slot="digital-clock"]')).toBeInTheDocument()
    // large shares the medium digital path and likewise omits the location text
    expect(container.textContent).not.toContain(localTimeFixtureData.location)
  })

  it('shows the analog face AND the digital readout at 2×2', () => {
    // 1×1 is analog, 2×1 is digital; the square carries both the way a desk
    // clock does. It previously reused the 2×1 row, pinning the readout to the
    // bottom of a square with nothing above it.
    const { container } = render(
      <WidgetSurface size="large">
        <LocalTimeContent data={localTimeFixtureData} />
      </WidgetSurface>
    )

    expect(container.querySelector('[data-slot="analog-clock"]')).toBeInTheDocument()
    expect(container.textContent).toMatch(/\d{2}/)
  })
})
