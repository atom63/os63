import { render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { WidgetSurface } from '@atom63/ui-react/widgets/primitives'
import { localTimeFixtureData } from '../fixtures'
import { getClockOffset, getClockTime } from './clock-time'
import { LocalTimeContent } from './local-time-view'

const dials = (container: HTMLElement) => container.querySelectorAll('[data-slot="analog-clock"]')

describe('LocalTimeContent', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date('2026-06-14T20:00:00Z') })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('fills 1×1 with one dial that names its city', () => {
    const { container } = render(
      <WidgetSurface size="small">
        <LocalTimeContent data={localTimeFixtureData} />
      </WidgetSurface>
    )
    expect(dials(container)).toHaveLength(1)
    expect(container.querySelector('[data-slot="analog-clock-name"]')).toHaveTextContent(
      localTimeFixtureData.location
    )
  })

  it.each(['medium', 'large'] as const)('shows four cities at %s', size => {
    const { container } = render(
      <WidgetSurface size={size}>
        <LocalTimeContent data={localTimeFixtureData} />
      </WidgetSurface>
    )
    expect(dials(container)).toHaveLength(4)
    expect(screen.getByRole('img', { name: 'Tokyo, 5:00 AM' })).toHaveAttribute('data-night')
    expect(screen.getByRole('img', { name: 'New York, 4:00 PM' })).not.toHaveAttribute('data-night')
  })
})

describe('clock time', () => {
  const at = new Date('2026-06-14T20:00:00Z')

  it('reads the time in a zone, midnight as 0', () => {
    expect(getClockTime(at, 'Asia/Kolkata')).toEqual({ hours: 1, minutes: 30, seconds: 0 })
    expect(getClockTime(new Date('2026-06-14T15:00:00Z'), 'Asia/Tokyo').hours).toBe(0)
  })

  // The tests run in UTC or in the machine's zone, so the offsets are compared, not spelled out.
  it('names the day and the hours between two clocks', () => {
    const own = Intl.DateTimeFormat().resolvedOptions().timeZone
    expect(getClockOffset(at, own)).toEqual({ day: 'Today', hours: '+0HRS' })
    const tokyo = getClockOffset(at, 'Asia/Tokyo')
    expect(['Today', 'Tomorrow']).toContain(tokyo.day)
    expect(tokyo.hours).toMatch(/^\+\d+(:\d\d)?HRS?$/)
  })
})
