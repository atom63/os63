import { act, render, screen } from '@testing-library/react'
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
    render(
      <TaskbarSystemArea
        isNotificationCenterOpen={false}
        isQuickSettingsOpen={false}
        onToggleNotificationCenter={vi.fn()}
        onToggleQuickSettings={vi.fn()}
      />
    )

    const clock = screen.getByRole('button', { name: 'Open notification center' })
    expect(clock).toHaveTextContent(/3:07\sPM/)
    expect(clock).toHaveTextContent('1/5/2027')

    act(() => {
      vi.advanceTimersByTime(60_000)
    })

    expect(clock).toHaveTextContent(/3:08\sPM/)
  })
})
