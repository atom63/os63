import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../provider'
import { useWindowManager } from '../../windowing'
import { MenuBarAppName } from './menu-bar-app-name'

function openFinderWithMenus() {
  useWindowManager.setState({
    apps: new Map(),
    focusedWindowId: null,
    hasRestoredWindowSession: true,
    isOverviewOpen: false,
    nextZIndex: 100,
    recentApps: [],
    recentAppSnapshots: [],
    recentDocuments: [],
    windows: new Map(),
  })
  const manager = useWindowManager.getState()
  manager.registerApp({
    component: () => null,
    description: 'finder app',
    icon: 'appWindow',
    id: 'finder',
    name: 'Finder',
  })
  const win = manager.launchApp('finder')
  if (!win) throw new Error('finder did not launch')
  useWindowManager
    .getState()
    .setWindowMenus(win.id, [
      { id: 'view', items: [{ id: 'as-grid', label: 'As Grid', run: () => {} }], label: 'View' },
    ])
}

function renderMenuBar() {
  render(
    <Os63Provider apps={[]} desktopAppId="finder">
      <MenuBarAppName />
    </Os63Provider>
  )
}

function setViewportWidth(width: number) {
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('matchMedia', () => ({ addEventListener() {}, removeEventListener() {} }))
}

describe('MenuBarAppName', () => {
  beforeEach(openFinderWithMenus)
  afterEach(() => vi.unstubAllGlobals())

  it("shows the app's menus in the bar on a wide screen", () => {
    setViewportWidth(1280)
    renderMenuBar()
    expect(screen.getByRole('menubar').textContent).toBe('ViewWindow')
  })

  // On a phone the app's menus overflowed the menu bar and were cut off.
  it('moves them into the app menu on a phone', async () => {
    setViewportWidth(390)
    renderMenuBar()
    expect(screen.queryByRole('menubar')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Finder' }))
    expect(await screen.findByRole('menuitem', { name: 'View' })).toBeTruthy()
  })

  it("shows the desktop app's own menus while no window is in front", async () => {
    setViewportWidth(1280)
    useWindowManager.setState({ focusedWindowId: null, windows: new Map() })
    renderMenuBar()
    expect(screen.getByRole('button', { name: 'Finder' })).toBeTruthy()
    await userEvent.click(screen.getByRole('menuitem', { name: 'File' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'New Finder Window' }))
    expect(useWindowManager.getState().windows.size).toBe(1)
  })

  it('goes back to the menus of the desktop when the desktop comes in front', () => {
    setViewportWidth(1280)
    renderMenuBar()
    expect(screen.queryByRole('menuitem', { name: 'File' })).toBeNull()
    act(() => useWindowManager.getState().focusDesktop())
    expect(screen.getByRole('menuitem', { name: 'File' })).toBeTruthy()
    expect(useWindowManager.getState().windows.size).toBe(1)
  })
  it('moves the window in front from the Window menu, and names every window of the app', async () => {
    setViewportWidth(1280)
    renderMenuBar()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Window' }))
    const row = await screen.findByRole('menuitemcheckbox', { name: 'Finder' })
    expect(row.getAttribute('aria-checked')).toBe('true')
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Zoom' }))
    expect([...useWindowManager.getState().windows.values()][0]?.state).toBe('maximized')
  })

  it('hides the app, which leaves the desktop in front, and shows it again', async () => {
    setViewportWidth(1280)
    renderMenuBar()
    await userEvent.click(screen.getByRole('button', { name: 'Finder' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Hide Finder' }))
    expect(useWindowManager.getState().focusedWindowId).toBeNull()

    await userEvent.click(screen.getByRole('button', { name: 'Finder' }))
    // Finder draws the desktop, so it never quits.
    expect(screen.queryByRole('menuitem', { name: 'Quit Finder' })).toBeNull()
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Show All' }))
    expect(useWindowManager.getState().focusedWindowId).not.toBeNull()
  })
})
