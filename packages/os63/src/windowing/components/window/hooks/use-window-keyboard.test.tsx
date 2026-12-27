import { render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { AppDefinition } from '../../../core/types'
import { WINDOW_Z_BASE } from '../../../core/window-layers'
import { useWindowManager } from '../stores/window-manager'
import { useWindowKeyboard } from './use-window-keyboard'

function KeyboardProbe() {
  useWindowKeyboard()
  return null
}

function SettingsApp() {
  return <div>Settings</div>
}

const settingsApp: AppDefinition = {
  component: SettingsApp,
  defaultSize: { height: 420, width: 520 },
  description: 'System settings',
  icon: 'appSettings',
  id: 'settings',
  isSingleton: true,
  name: 'Settings',
}

function resetWindowManager() {
  useWindowManager.setState({
    apps: new Map(),
    focusedWindowId: null,
    hasRestoredWindowSession: false,
    isOverviewOpen: false,
    nextZIndex: WINDOW_Z_BASE,
    recentApps: [],
    recentAppSnapshots: [],
    recentDocuments: [],
    windows: new Map(),
  })
}

beforeEach(resetWindowManager)
afterEach(resetWindowManager)

describe('useWindowKeyboard', () => {
  it('opens Settings with Cmd/Ctrl + comma', () => {
    useWindowManager.getState().registerApp(settingsApp)
    render(<KeyboardProbe />)

    const event = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: ',',
      metaKey: true,
    })
    window.dispatchEvent(event)

    const windows = useWindowManager.getState().getWindows()
    expect(event.defaultPrevented).toBe(true)
    expect(windows).toHaveLength(1)
    expect(windows[0]?.appId).toBe('settings')
  })

  it('closes window overview with Escape', () => {
    useWindowManager.setState({ isOverviewOpen: true })
    render(<KeyboardProbe />)

    const event = new KeyboardEvent('keydown', {
      bubbles: true,
      cancelable: true,
      key: 'Escape',
    })
    window.dispatchEvent(event)

    expect(event.defaultPrevented).toBe(true)
    expect(useWindowManager.getState().isOverviewOpen).toBe(false)
  })

  it('toggles the focused Settings window between open and minimized', () => {
    useWindowManager.getState().registerApp(settingsApp)
    render(<KeyboardProbe />)

    window.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: ',', metaKey: true }))
    window.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: ',', metaKey: true }))

    let windows = useWindowManager.getState().getWindows()
    expect(windows).toHaveLength(1)
    expect(windows[0]?.state).toBe('minimized')
    expect(useWindowManager.getState().focusedWindowId).toBeNull()

    window.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: ',', metaKey: true }))

    windows = useWindowManager.getState().getWindows()
    expect(windows).toHaveLength(1)
    expect(windows[0]?.state).toBe('normal')
    expect(useWindowManager.getState().focusedWindowId).toBe(windows[0]?.id)
  })
})
