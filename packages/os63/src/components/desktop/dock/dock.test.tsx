import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../../provider'
import { type AppDefinition, useWindowManager } from '../../../windowing'
import type { DesktopFilesConfig } from '../../../core/desktop-files'
import { changeDockSettings } from '../../../stores/dock-store'
import { Dock } from './dock'
import { DockShelf } from './dock-shelf'

const apps: AppDefinition[] = ['Finder', 'Notes'].map(name => ({
  component: () => null,
  description: `${name} app`,
  icon: 'appWindow',
  id: name.toLowerCase(),
  isPinned: true,
  name,
}))

const openTrash = vi.fn()
const files: DesktopFilesConfig = {
  files: [],
  getDesktopMenu: () => [],
  getDropEffect: () => null,
  getFileMenu: () => [],
  getMenus: () => [],
  onDragEnd: () => {},
  onDragStart: () => {},
  onDrop: () => {},
  onOpen: () => {},
  onRename: () => {},
  trash: {
    getMenu: () => [{ id: 'empty', label: 'Empty Trash…' }],
    id: 'trash',
    isEmpty: true,
    name: 'Trash',
    onOpen: openTrash,
  },
}

const getNames = () =>
  screen.getAllByRole('button').map(button => button.getAttribute('aria-label'))
const openMenu = (name: string) =>
  userEvent.pointer({ keys: '[MouseRight]', target: screen.getByRole('button', { name }) })
const launch = (appId: string) => act(() => void useWindowManager.getState().launchApp(appId, {}))

describe('Dock', () => {
  const screenListeners = new Set<() => void>()
  beforeEach(() => {
    screenListeners.clear()
    vi.stubGlobal('matchMedia', () => ({
      addEventListener: (_: string, listener: () => void) => screenListeners.add(listener),
      matches: false,
      removeEventListener() {},
    }))
    useWindowManager.setState({ apps: new Map(), windows: new Map() })
    for (const app of apps) useWindowManager.getState().registerApp(app)
    render(
      <Os63Provider apps={apps} desktopFiles={files}>
        <Dock toggleLauncherFlyout={() => {}} />
      </Os63Provider>
    )
  })
  afterEach(() => {
    act(() => changeDockSettings({ minimizesIntoAppIcon: false }))
    vi.unstubAllGlobals()
  })

  // The icon is a picture, and its menu once wrapped it in a second, nameless button.
  it('gives each item one button with its name, and ends with the Trash', () => {
    expect(getNames()).toEqual(['Open Apps', 'Finder', 'Notes', 'Trash, empty'])
  })

  it('opens the menu of an app, and opens a window from it', async () => {
    await openMenu('Notes')
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Open' }))
    expect([...useWindowManager.getState().windows.values()].map(({ appId }) => appId)).toEqual([
      'notes',
    ])
  })

  it('opens the Trash, and its menu', async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Trash, empty' }))
    expect(openTrash).toHaveBeenCalledOnce()
    await openMenu('Trash, empty')
    expect(await screen.findByRole('menuitem', { name: 'Empty Trash…' })).toBeInTheDocument()
  })

  it('keeps a minimized window until it is opened again', async () => {
    launch('notes')
    const [id = ''] = useWindowManager.getState().windows.keys()
    act(() => useWindowManager.getState().minimizeWindow(id))
    await userEvent.click(screen.getByRole('button', { name: /minimized window/ }))
    expect(useWindowManager.getState().windows.get(id)?.state).toBe('normal')
  })

  it('opens the menu on a held press, and the release leaves it open', async () => {
    const notes = screen.getByRole('button', { name: 'Notes' })
    const user = userEvent.setup()
    await user.pointer({ keys: '[TouchA>]', target: notes })
    await screen.findByRole('menuitem', { name: 'Open' })
    await user.pointer({ keys: '[/TouchA]', target: notes })
    await new Promise(resolve => setTimeout(resolve, 100))
    expect(useWindowManager.getState().windows.size).toBe(0)
    await user.click(screen.getByRole('menuitem', { name: 'Open' }))
    expect(useWindowManager.getState().windows.size).toBe(1)
  })

  it('brings a window back as it was before it was minimized', () => {
    launch('notes')
    const [id = ''] = useWindowManager.getState().windows.keys()
    act(() => {
      useWindowManager.getState().maximizeWindow(id)
      useWindowManager.getState().minimizeWindow(id)
      useWindowManager.getState().focusWindow(id)
    })
    expect(useWindowManager.getState().windows.get(id)?.state).toBe('maximized')
  })

  it('has no place for minimized windows when they go into the icon of their app', () => {
    act(() => changeDockSettings({ minimizesIntoAppIcon: true }))
    launch('notes')
    const [id = ''] = useWindowManager.getState().windows.keys()
    act(() => useWindowManager.getState().minimizeWindow(id))
    expect(screen.queryByRole('button', { name: /minimized window/ })).toBeNull()
  })

  it('is as wide as its icons on a phone, not as wide as the screen', () => {
    act(() => {
      vi.stubGlobal('innerWidth', 390)
      for (const listener of screenListeners) listener()
    })
    const shelf = document.querySelector('[data-slot=os-launcher]')
    expect(shelf).toHaveClass('w-fit', 'max-w-full')
    expect(shelf).not.toHaveClass('w-full')
  })

  it('goes back to the home screen from the icon of the app in front, on a phone only', async () => {
    const front = () => useWindowManager.getState().focusedWindowId
    launch('notes')
    await userEvent.click(screen.getByRole('button', { name: 'Notes' }))
    expect(front()).not.toBeNull()

    act(() => {
      vi.stubGlobal('innerWidth', 390)
      for (const listener of screenListeners) listener()
    })
    launch('finder')
    await userEvent.click(screen.getByRole('button', { name: 'Finder' }))
    expect(front()).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Finder' }))
    expect(front()).not.toBeNull()
  })
})

describe('DockShelf', () => {
  it('hides again when the pointer leaves by the edge that brought it back', async () => {
    vi.stubGlobal('matchMedia', () => ({
      addEventListener() {},
      matches: false,
      removeEventListener() {},
    }))
    changeDockSettings({ autoHides: true })
    const { container, unmount } = render(
      <Os63Provider apps={apps} uiTheme="macos">
        <DockShelf isReady keepsShown={false} risesAtOnce={false}>
          Dock
        </DockShelf>
      </Os63Provider>
    )
    const isHidden = () => container.querySelector('[data-dock-hidden]') !== null
    const getEdge = () => container.querySelector('[data-slot=os-launcher-edge]') ?? container
    expect(isHidden()).toBe(true)
    await userEvent.hover(getEdge())
    expect(isHidden()).toBe(false)
    await userEvent.unhover(getEdge())
    await waitFor(() => expect(isHidden()).toBe(true))
    unmount()
    changeDockSettings({ autoHides: false })
    vi.unstubAllGlobals()
  })
})
