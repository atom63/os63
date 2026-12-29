import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../../../../provider'
import { useQuickSettingsStore } from '../../../../../stores/quick-settings-store'
import { TaskbarSystemArea } from '../system-area'
import { CalendarPanel } from './calendar-panel'
import { QuickSettingsPanel } from './quick-settings-panel'

function reportBattery(level: number, charging = false) {
  const battery = Object.assign(new EventTarget(), { charging, level })
  Object.defineProperty(navigator, 'getBattery', {
    configurable: true,
    value: () => Promise.resolve(battery),
  })
}

beforeEach(() => {
  localStorage.clear()
  useQuickSettingsStore.setState({ brightness: 100, isNightShift: false })
  vi.stubGlobal(
    'ResizeObserver',
    class {
      disconnect() {}
      observe() {}
      unobserve() {}
    }
  )
})

afterEach(() => {
  Reflect.deleteProperty(navigator, 'getBattery')
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function renderTray() {
  render(
    <TaskbarSystemArea
      isCalendarOpen={false}
      isQuickSettingsOpen={false}
      onToggleCalendar={() => {}}
      onToggleQuickSettings={() => {}}
    />
  )
}

describe('the end of the taskbar', () => {
  it('says the battery the device reports, not a fixed one', async () => {
    reportBattery(0.42, true)
    renderTray()
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Quick settings, online, battery 42%, charging' })
      ).toBeTruthy()
    )
  })

  it('says nothing of a battery where there is none', () => {
    renderTray()
    expect(screen.getByRole('button', { name: 'Quick settings, online' })).toBeTruthy()
  })
})

describe('QuickSettingsPanel', () => {
  const setTheme = vi.fn()
  const onClose = vi.fn()
  const open = () =>
    render(
      <Os63Provider apps={[]} theme={{ setTheme, theme: 'light' }}>
        <QuickSettingsPanel onClose={onClose} open />
      </Os63Provider>
    )

  it('turns dark mode and night light on', () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Dark mode' }))
    expect(setTheme).toHaveBeenCalledWith('dark')
    const nightLight = screen.getByRole('button', { name: 'Night light' })
    expect(nightLight.getAttribute('aria-pressed')).toBe('false')
    fireEvent.click(nightLight)
    expect(nightLight.getAttribute('aria-pressed')).toBe('true')
  })

  it('closes on Escape', () => {
    open()
    fireEvent.keyDown(screen.getByRole('button', { name: 'Night light' }), { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })
})

describe('CalendarPanel', () => {
  it('opens on today, and names the day picked', () => {
    vi.useFakeTimers({ now: new Date(2027, 0, 5, 15, 7), toFake: ['Date'] })
    render(<CalendarPanel onClose={() => {}} open />)
    expect(screen.getByText('Tuesday, January 5')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /January 14/ }))
    expect(screen.getByText('Thursday, January 14')).toBeTruthy()
  })
})
