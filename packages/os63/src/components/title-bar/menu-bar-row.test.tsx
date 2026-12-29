import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../provider'
import { useWindowManager } from '../../windowing'
import { MenuBarMenus } from './menu-bar-row'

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
      <MenuBarMenus />
    </Os63Provider>
  )
}

const getMenuNames = () =>
  screen.getAllByRole('menuitem').map(item => item.getAttribute('aria-label') ?? item.textContent)

function setViewportWidth(width: number) {
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('matchMedia', () => ({ addEventListener() {}, removeEventListener() {} }))
}

describe('MenuBarMenus', () => {
  beforeEach(openFinderWithMenus)
  afterEach(() => vi.unstubAllGlobals())

  it("shows the app's menus in the bar on a wide screen", () => {
    setViewportWidth(1280)
    renderMenuBar()
    expect(getMenuNames()).toEqual(['System', 'Finder', 'View', 'Window'])
  })

  // On a phone the app's menus overflowed the menu bar and were cut off.
  it('moves them into the app menu on a phone', async () => {
    setViewportWidth(390)
    renderMenuBar()
    expect(getMenuNames()).toEqual(['System', 'Finder'])
    await userEvent.click(screen.getByRole('menuitem', { name: 'Finder' }))
    expect(await screen.findByRole('menuitem', { name: 'View' })).toBeTruthy()
  })

  it('leaves out what a full-screen app cannot do, and keys nobody can press, on a phone', async () => {
    setViewportWidth(390)
    renderMenuBar()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Finder' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Window' }))
    expect(await screen.findByRole('menuitemcheckbox', { name: 'Finder' })).toBeTruthy()
    for (const name of ['Minimize', 'Zoom', 'Center']) {
      expect(screen.queryByRole('menuitem', { name })).toBeNull()
    }
    expect(document.querySelector('[data-slot$=shortcut]')).toBeNull()
  })

  it("shows the desktop app's own menus while no window is in front", async () => {
    setViewportWidth(1280)
    useWindowManager.setState({ focusedWindowId: null, windows: new Map() })
    renderMenuBar()
    expect(screen.getByRole('menuitem', { name: 'Finder' })).toBeTruthy()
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
    await userEvent.click(screen.getByRole('menuitem', { name: 'Finder' }))
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Hide Finder' }))
    expect(useWindowManager.getState().focusedWindowId).toBeNull()

    await userEvent.click(screen.getByRole('menuitem', { name: 'Finder' }))
    // Finder draws the desktop, so it never quits.
    expect(screen.queryByRole('menuitem', { name: 'Quit Finder' })).toBeNull()
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Show All' }))
    expect(useWindowManager.getState().focusedWindowId).not.toBeNull()
  })

  it('goes from the menu of the system to the next ones with the arrow keys', async () => {
    setViewportWidth(1280)
    renderMenuBar()
    await userEvent.click(screen.getByRole('menuitem', { name: 'System' }))
    expect(await screen.findByRole('menuitem', { name: 'Lock Screen' })).toBeTruthy()
    await userEvent.keyboard('{ArrowRight}')
    expect(await screen.findByRole('menuitem', { name: 'Hide Finder' })).toBeTruthy()
  })

  // With the focus left on the bar, the window in front heard none of its keys.
  it('gives the focus back once a menu opened with the pointer closes', async () => {
    setViewportWidth(1280)
    renderMenuBar()
    const field = document.body.appendChild(document.createElement('input'))
    field.focus()
    await userEvent.click(screen.getByRole('menuitem', { name: 'Finder' }))
    await screen.findByRole('menuitem', { name: 'Hide Finder' })
    await userEvent.keyboard('{Escape}')
    await waitFor(() => expect(field).toHaveFocus())
    field.remove()
  })
})
