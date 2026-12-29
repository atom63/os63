import { act, render, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../../provider'
import type { AppDefinition } from '../../core/types'
import { useWindowManager } from './stores/window-manager'
import { WindowFrameContainer } from './window-frame-container'

const apps: AppDefinition[] = ['Finder', 'Notes'].map(name => ({
  component: () => null,
  description: `${name} app`,
  icon: 'appWindow',
  id: name.toLowerCase(),
  name,
}))

let onScreenChange = new Set<() => void>()
const setWidth = (width: number) => {
  vi.stubGlobal('innerWidth', width)
  for (const listener of onScreenChange) listener()
  window.dispatchEvent(new Event('resize'))
}

function Frames() {
  const windows = useWindowManager(state => state.windows)
  const focusedWindowId = useWindowManager(state => state.focusedWindowId)
  return [...windows.keys()].map(id => (
    <WindowFrameContainer
      focusedWindowId={focusedWindowId}
      isSetAside={false}
      key={id}
      overviewPlacement={null}
      windowId={id}
    />
  ))
}

const manager = () => useWindowManager.getState()
const frame = (appId: string) => {
  const id = [...manager().windows.values()].find(win => win.appId === appId)?.id
  const element = document.querySelector<HTMLElement>(`[data-window-id="${id}"]`)
  if (!element) throw new Error(`${appId} has no window`)
  return element
}

describe('a window on a phone', () => {
  beforeEach(() => {
    onScreenChange = new Set()
    vi.stubGlobal('matchMedia', () => ({
      addEventListener: (_: string, listener: () => void) => onScreenChange.add(listener),
      matches: false,
      removeEventListener: (_: string, listener: () => void) => onScreenChange.delete(listener),
    }))
    setWidth(390)
    useWindowManager.setState({ apps: new Map(), isOverviewOpen: false, windows: new Map() })
    for (const app of apps) {
      manager().registerApp(app)
      manager().launchApp(app.id, {})
    }
    render(
      <Os63Provider apps={apps}>
        <Frames />
      </Os63Provider>
    )
  })
  afterEach(() => vi.unstubAllGlobals())

  it('shows the app in front alone, with no traffic lights', async () => {
    await waitFor(() => expect(frame('finder')).not.toBeVisible())
    expect(frame('notes')).toBeVisible()
    expect(frame('notes').querySelector('[aria-label="Minimize"], [aria-label="Close"]')).toBeNull()

    act(() => manager().focusDesktop())
    await waitFor(() => expect(frame('notes')).not.toBeVisible())
  })

  // The windows behind stayed hidden for good once the screen was wide again.
  it('shows every window again, in its own place, on a larger screen', async () => {
    const places = () =>
      [...manager().windows.values()].map(({ position, size }) => [position, size])
    const before = structuredClone(places())
    await waitFor(() => expect(frame('finder')).not.toBeVisible())

    act(() => setWidth(1440))
    await waitFor(() => expect(frame('finder')).toBeVisible())
    expect(frame('notes')).toBeVisible()
    expect(places()).toEqual(before)
  })
})
