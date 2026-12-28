import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Os63Provider } from '../../../provider'
import { type AppDefinition, useWindowManager } from '../../../windowing'
import type { DesktopFilesConfig } from '../../../core/desktop-files'
import { changeDockSettings } from '../../../stores/dock-store'
import { Dock } from './dock'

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
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      addEventListener() {},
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
})
