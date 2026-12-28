import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../../provider'
import { useQuickSettingsStore } from '../../../stores/quick-settings-store'
import { DesktopNightShiftOverlay } from '../desktop-night-shift-overlay'
import { ControlCenter } from './control-center'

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
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

interface Options {
  onClose?: () => void
  theme?: 'dark' | 'light'
}

function renderControlCenter({ theme = 'light', onClose = () => {} }: Options = {}) {
  const setTheme = vi.fn()
  render(
    <Os63Provider apps={[]} theme={{ setTheme, theme }}>
      <ControlCenter onClose={onClose} open />
      <DesktopNightShiftOverlay />
    </Os63Provider>
  )
  return { setTheme }
}

describe('ControlCenter', () => {
  it('turns Dark Mode on and off', () => {
    const { setTheme } = renderControlCenter({ theme: 'dark' })
    const toggle = screen.getByRole('button', { name: 'Dark Mode' })
    expect(toggle.getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(toggle)
    expect(setTheme).toHaveBeenCalledWith('light')
  })

  it('warms the screen with Night Shift, and remembers it', () => {
    renderControlCenter()
    const overlay = () => document.querySelector('[data-slot="desktop-night-shift-overlay"]')
    expect(overlay()).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Night Shift' }))
    expect(overlay()).not.toBeNull()
    expect(JSON.stringify(localStorage)).toContain('isNightShift')
  })

  it('shows the connection the device has', () => {
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(true)
    renderControlCenter()
    expect(screen.getByText('Connected')).toBeTruthy()
    onLine.mockReturnValue(false)
    act(() => void window.dispatchEvent(new Event('offline')))
    expect(screen.getByText('Offline')).toBeTruthy()
  })

  it('leaves out what the browser cannot do', () => {
    renderControlCenter()
    expect(screen.queryByRole('button', { name: 'Full Screen' })).toBeNull()
    expect(screen.queryByText('Battery')).toBeNull()
  })

  it('takes the focus, and closes with Escape', () => {
    const onClose = vi.fn()
    renderControlCenter({ onClose })
    const panel = screen.getByRole('region', { name: 'Control Center' })
    expect(panel.contains(document.activeElement)).toBe(true)
    fireEvent.keyDown(screen.getByRole('button', { name: 'Night Shift' }), { key: 'Escape' })
    expect(onClose).toHaveBeenCalledOnce()
  })
})
