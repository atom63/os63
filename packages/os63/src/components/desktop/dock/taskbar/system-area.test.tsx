import { act, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TaskbarSystemArea } from './system-area'

describe('TaskbarSystemArea', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2027, 0, 5, 15, 7, 30))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('shows the current time and date, and keeps them current', () => {
    const { container } = render(
      <TaskbarSystemArea
        isCalendarOpen={false}
        isQuickSettingsOpen={false}
        onToggleCalendar={vi.fn()}
        onToggleQuickSettings={vi.fn()}
      />
    )

    const clock = container.querySelector('[data-slot=os-launcher-clock]')
    expect(clock).toHaveTextContent(/3:07\sPM/)
    expect(clock).toHaveTextContent('1/5/2027')

    act(() => {
      vi.advanceTimersByTime(60_000)
    })

    expect(clock).toHaveTextContent(/3:08\sPM/)
  })
})
