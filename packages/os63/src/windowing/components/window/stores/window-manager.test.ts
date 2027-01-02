import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AppDefinition, LaunchAppOptions } from '../../../core/types'
import { getStateBeforeMinimize } from '../../../core/window-behavior'
import { useWindowManager } from './window-manager'
import {
  clearRecents,
  loadPinnedAppIds,
  loadRecents,
  savePinnedAppIds,
} from './window-manager-recents'
import { clearWindowStates } from './window-manager-persistence'
import { clearWindowSession, loadWindowSession } from './window-session-persistence'

function resetWindowManager() {
  useWindowManager.setState({
    apps: new Map(),
    focusedWindowId: null,
    hasRestoredWindowSession: true,
    isOverviewOpen: false,
    nextZIndex: 100,
    recentApps: [],
    recentAppSnapshots: [],
    recentDocuments: [],
    shownDocuments: new Map(),
    windows: new Map(),
  })
}

function createFixedSizeApp(id: string): AppDefinition {
  return {
    component: () => null,
    description: `${id} app`,
    id,
    icon: 'appWindow',
    isMaximizable: false,
    isResizable: false,
    name: id,
  }
}

describe('offsetWindows', () => {
  it('moves free windows, keeps maximized ones in place, and never goes above the stage', () => {
    resetWindowManager()
    const manager = useWindowManager.getState()
    for (const id of ['floating-app', 'maximized-app']) {
      manager.registerApp({ ...createFixedSizeApp(id), isMaximizable: true })
    }
    const free = manager.launchApp('floating-app')?.id ?? ''
    const maximized = manager.launchApp('maximized-app')?.id ?? ''
    manager.moveWindow(free, { x: 60, y: 30 })
    manager.maximizeWindow(maximized)
    const maximizedPosition = useWindowManager.getState().windows.get(maximized)?.position

    manager.offsetWindows(40)
    expect(useWindowManager.getState().windows.get(free)?.position).toEqual({ x: 60, y: 70 })
    expect(useWindowManager.getState().windows.get(maximized)?.position).toEqual(maximizedPosition)

    manager.offsetWindows(-100)
    expect(useWindowManager.getState().windows.get(free)?.position).toEqual({ x: 60, y: 0 })
  })
})

describe('window manager maximize/snap constraints', () => {
  it('does not maximize or snap a non-maximizable window via any path', () => {
    resetWindowManager()
    const manager = useWindowManager.getState()

    manager.registerApp(createFixedSizeApp('calculator'))
    const win = manager.launchApp('calculator')
    const id = win?.id ?? ''
    expect(useWindowManager.getState().windows.get(id)?.state).toBe('normal')

    // Title-bar double-click / button delegate to toggleMaximize.
    useWindowManager.getState().toggleMaximize(id)
    expect(useWindowManager.getState().windows.get(id)?.state).toBe('normal')

    // Drag-to-top edge delegates to maximizeWindow.
    useWindowManager.getState().maximizeWindow(id)
    expect(useWindowManager.getState().windows.get(id)?.state).toBe('normal')

    // Drag-to-side edge delegates to snapWindow.
    useWindowManager.getState().snapWindow(id, 'left')
    expect(useWindowManager.getState().windows.get(id)?.state).toBe('normal')
  })

  it('still maximizes a normal (maximizable) window', () => {
    resetWindowManager()
    const manager = useWindowManager.getState()

    manager.registerApp({ ...createFixedSizeApp('finder'), isMaximizable: true })
    const win = manager.launchApp('finder')
    const id = win?.id ?? ''

    useWindowManager.getState().toggleMaximize(id)
    expect(useWindowManager.getState().windows.get(id)?.state).toBe('maximized')
  })
})

describe('a minimized window that comes back', () => {
  const setUp = () => {
    resetWindowManager()
    const manager = useWindowManager.getState()
    manager.registerApp({
      ...createFixedSizeApp('notes'),
      isMaximizable: true,
      session: { restore: true },
    })
    return { id: manager.launchApp('notes')?.id ?? '', manager }
  }
  const getWindow = (id: string) => useWindowManager.getState().windows.get(id)

  it('fills the screen it comes back to, not the one it left', () => {
    const width = window.innerWidth
    const { id, manager } = setUp()
    manager.maximizeWindow(id)
    const before = getWindow(id)?.size.width ?? 0
    manager.minimizeWindow(id)
    window.innerWidth = width - 200
    manager.focusWindow(id)
    window.innerWidth = width
    expect(getWindow(id)).toMatchObject({ size: { width: before - 200 }, state: 'maximized' })
  })

  it('keeps the state it had through a reload, also in a session saved without it', async () => {
    const { id, manager } = setUp()
    manager.snapWindow(id, 'left')
    manager.minimizeWindow(id)
    await vi.waitFor(() =>
      expect(loadWindowSession()?.windows[0]?.metadata?.stateBeforeMinimize).toBe('snapped')
    )
    clearWindowSession()

    const metadata = { restoreSize: { height: 1, width: 1 } }
    expect(getStateBeforeMinimize({ metadata: {} })).toBe('normal')
    expect(getStateBeforeMinimize({ metadata })).toBe('maximized')
    expect(getStateBeforeMinimize({ metadata: { ...metadata, snapDirection: 'left' } })).toBe(
      'snapped'
    )
  })
})

describe('a hidden app', () => {
  const states = () =>
    [...useWindowManager.getState().windows.values()].map(({ state }) => state).join(' ')

  it('goes away with all of its windows and comes back with them as they were', async () => {
    resetWindowManager()
    const manager = useWindowManager.getState()
    for (const id of ['writer', 'reader']) {
      manager.registerApp({
        ...createFixedSizeApp(id),
        isMaximizable: true,
        isSingleton: false,
        session: { restore: true },
      })
    }
    const reader = manager.launchApp('reader')?.id ?? ''
    const first = manager.launchApp('writer', { page: 1 })?.id ?? ''
    const second = manager.launchApp('writer', { page: 2 })?.id ?? ''
    manager.snapWindow(first, 'left')

    manager.hideApp('writer')
    expect(states()).toBe('normal minimized minimized')
    expect(useWindowManager.getState().focusedWindowId).toBe(reader)
    await vi.waitFor(() => {
      expect(loadWindowSession()?.windows[1]?.metadata).toMatchObject({
        isHidden: true,
        stateBeforeMinimize: 'snapped',
      })
    })
    clearWindowSession()

    manager.focusWindow(second)
    expect(states()).toBe('normal snapped normal')
    const zIndexOf = (id: string) => useWindowManager.getState().windows.get(id)?.zIndex ?? 0
    expect(zIndexOf(second)).toBeGreaterThan(zIndexOf(first))
    expect(zIndexOf(first)).toBeGreaterThan(zIndexOf(reader))
  })

  it('leaves the windows in the Dock there when everything is shown', () => {
    resetWindowManager()
    const manager = useWindowManager.getState()
    for (const id of ['writer', 'reader']) manager.registerApp(createFixedSizeApp(id))
    const writer = manager.launchApp('writer')?.id ?? ''
    manager.launchApp('reader')
    manager.minimizeWindow(writer)

    manager.hideOtherApps('writer')
    expect(states()).toBe('minimized minimized')
    expect(useWindowManager.getState().focusedWindowId).toBeNull()
    manager.showHiddenApps()
    expect(states()).toBe('minimized normal')
  })
})

describe('hiding beside other windows', () => {
  const setUp = () => {
    resetWindowManager()
    const manager = useWindowManager.getState()
    for (const id of ['writer', 'reader']) {
      manager.registerApp({
        ...createFixedSizeApp(id),
        isSingleton: false,
        mountPolicy: 'preserve-minimized',
      })
    }
    const open = (id: string, page = 1) => manager.launchApp(id, { page })?.id ?? ''
    return { manager, open }
  }
  const getWindow = (id: string) => useWindowManager.getState().windows.get(id)

  it('never leaves an app in front that is away but keeps running', () => {
    const { manager, open } = setUp()
    const reader = open('reader')
    open('writer')
    manager.hideApp('writer')
    expect(useWindowManager.getState().focusedWindowId).toBe(reader)
  })

  it('brings the hidden windows back when the app opens a new one', () => {
    const { manager, open } = setUp()
    const first = open('writer', 1)
    manager.hideApp('writer')
    const second = open('writer', 2)
    expect(getWindow(first)?.state).toBe('normal')
    expect(useWindowManager.getState().focusedWindowId).toBe(second)
  })

  it('brings them back with a window that was in the Dock', () => {
    const { manager, open } = setUp()
    const first = open('writer', 1)
    const second = open('writer', 2)
    manager.minimizeWindow(second)
    manager.hideApp('writer')
    manager.focusWindow(second)
    expect([getWindow(first)?.state, getWindow(second)?.state]).toEqual(['normal', 'normal'])
  })

  it('keeps the window in front there when everything is shown', () => {
    const { manager, open } = setUp()
    const reader = open('reader')
    const writer = open('writer')
    manager.hideApp('writer')
    manager.showHiddenApps()
    expect(useWindowManager.getState().focusedWindowId).toBe(reader)
    expect(getWindow(reader)?.zIndex).toBeGreaterThan(getWindow(writer)?.zIndex ?? 0)
  })
})

describe('launchApp', () => {
  it('keeps launched app content out of window state', () => {
    resetWindowManager()
    const manager = useWindowManager.getState()

    manager.registerApp(createFixedSizeApp('primary'))

    const launchedWindow = manager.launchApp('primary', { source: 'test' })

    expect(launchedWindow?.content).toBeUndefined()
    expect(launchedWindow?.metadata.appProps).toEqual({ source: 'test' })
  })

  it('gives a window its own props, also when the app was last closed maximized', () => {
    resetWindowManager()
    const manager = useWindowManager.getState()
    manager.registerApp({ ...createFixedSizeApp('viewer'), isMaximizable: true })

    const first = manager.launchApp('viewer', { file: 'a.png' })?.id ?? ''
    manager.maximizeWindow(first)
    manager.closeWindow(first)

    expect(manager.launchApp('viewer', { file: 'b.png' })?.metadata.appProps).toEqual({
      file: 'b.png',
    })
  })
})

describe('setAppPinned', () => {
  it('keeps the pin of an app that is not registered now', () => {
    resetWindowManager()
    savePinnedAppIds(['away', 'here'])
    const manager = useWindowManager.getState()
    manager.registerApp(createFixedSizeApp('here'))
    manager.registerApp(createFixedSizeApp('other'))

    manager.setAppPinned('here', true)
    manager.setAppPinned('other', true)
    expect(loadPinnedAppIds()).toEqual(['here', 'other', 'away'])

    manager.setAppPinned('here', false)
    expect(loadPinnedAppIds()).toEqual(['other', 'away'])
  })
})

describe('the Document Viewer, which Preview took over', () => {
  const pdf = { src: '/a.pdf', title: 'A.pdf' }

  it('opens a window it left behind, and its recent files, in Preview', () => {
    localStorage.setItem(
      'os63-window-session-v1',
      JSON.stringify({
        desktop: { drawerScopes: [], focusedWindowId: null },
        savedAt: '2026-12-01T00:00:00.000Z',
        version: 1,
        windows: [
          {
            appId: 'document',
            id: 'document-1',
            position: { x: 10, y: 40 },
            props: pdf,
            size: { height: 400, width: 500 },
            state: 'normal',
            title: 'A.pdf',
            zIndex: 100,
          },
        ],
      })
    )
    expect(loadWindowSession()?.windows).toMatchObject([{ appId: 'preview', props: pdf }])
  })

  it('opens a Markdown window that was left open in Preview', () => {
    const props = { markdownUrl: '/a.md', title: 'A' }
    localStorage.setItem(
      'os63-window-session-v1',
      JSON.stringify({
        desktop: { drawerScopes: [], focusedWindowId: null },
        savedAt: '2026-12-01T00:00:00.000Z',
        version: 1,
        windows: [
          {
            appId: 'mdx-viewer',
            id: 'markdown-1',
            position: { x: 10, y: 40 },
            props,
            size: { height: 400, width: 500 },
            state: 'normal',
            title: 'A',
            zIndex: 100,
          },
        ],
      })
    )
    expect(loadWindowSession()?.windows).toMatchObject([{ appId: 'preview', props }])
  })

  it('keeps one window for a Markdown file, and lists it as one', () => {
    resetWindowManager()
    const { launchApp, registerApp } = useWindowManager.getState()
    registerApp({ ...createFixedSizeApp('preview'), isSingleton: false })
    const first = launchApp('preview', { markdownUrl: '/a.md', title: 'A' })
    expect(launchApp('preview', { markdownUrl: '/a.md', title: 'A' })?.id).toBe(first?.id)
    expect(launchApp('preview', { markdownUrl: '/b.md', title: 'B' })?.id).not.toBe(first?.id)
    expect(useWindowManager.getState().recentDocuments[0]?.kind).toBe('markdown')
  })

  it('lists a file and an app once when both names were saved', () => {
    const lastOpenedAt = '2026-12-01T00:00:00.000Z'
    clearRecents()
    localStorage.setItem(
      'os63-window-recents-v1',
      JSON.stringify({
        apps: [
          { appId: 'preview', lastOpenedAt },
          { appId: 'document', lastOpenedAt },
        ],
        documents: [
          {
            appId: 'document',
            id: 'document:/a.pdf',
            kind: 'document',
            lastOpenedAt,
            title: 'A.pdf',
            url: '/a.pdf',
          },
        ],
      })
    )
    const recents = loadRecents()
    expect(recents.apps.map(app => app.appId)).toEqual(['preview'])
    expect(recents.documents.map(file => file.id)).toEqual(['preview:/a.pdf'])
  })

  it('keeps one window for a PDF', () => {
    resetWindowManager()
    const { launchApp, registerApp } = useWindowManager.getState()
    registerApp({ ...createFixedSizeApp('preview'), isSingleton: false })
    const first = launchApp('preview', pdf)
    launchApp('preview', { images: ['/a.webp'] })
    expect(launchApp('preview', pdf)?.id).toBe(first?.id)
    expect(useWindowManager.getState().windows.size).toBe(2)
  })
})

describe('a size saved before the limits of its app changed', () => {
  const saved = { position: { x: 80, y: 80 }, size: { height: 380, width: 520 }, state: 'normal' }
  const about: AppDefinition = {
    ...createFixedSizeApp('about-system'),
    defaultSize: { height: 440, width: 300 },
    maxSize: { height: 440, width: 300 },
    minSize: { height: 440, width: 300 },
    session: { restore: true },
  }
  afterEach(() => localStorage.clear())

  it('comes back inside the new limits when the app opens', () => {
    resetWindowManager()
    localStorage.setItem(
      'os63:window-positions:v1',
      JSON.stringify({ 'about-system': { ...saved, appId: 'about-system' } })
    )
    useWindowManager.getState().registerApp(about)
    const window = useWindowManager.getState().launchApp('about-system')
    expect(window?.position).toEqual(saved.position)
    expect(window?.size).toEqual(about.maxSize)
  })
})

describe('a window opened on a phone', () => {
  const setWidth = (width: number) => vi.stubGlobal('innerWidth', width)
  const app: AppDefinition = { ...createFixedSizeApp('notes'), isResizable: true }

  afterEach(() => {
    vi.unstubAllGlobals()
    clearWindowStates()
  })

  it('goes back to the place it had on a larger screen', () => {
    resetWindowManager()
    const manager = useWindowManager.getState()
    manager.registerApp(app)
    setWidth(1440)
    const before = manager.launchApp('notes')?.id ?? ''
    manager.moveWindow(before, { x: 500, y: 60 })
    manager.closeWindow(before)

    setWidth(390)
    const id = manager.launchApp('notes')?.id ?? ''
    manager.hideApp('notes')
    manager.focusWindow(id)
    setWidth(1440)
    manager.adjustWindowsToViewport()
    expect(useWindowManager.getState().windows.get(id)?.position).toEqual({ x: 500, y: 60 })
  })

  it('stands in the middle of the larger screen, not where the middle of the phone was', () => {
    resetWindowManager()
    const manager = useWindowManager.getState()
    setWidth(390)
    const { id } = manager.openWindow({
      appId: 'about',
      position: 'center',
      size: { height: 300, width: 400 },
      title: 'About',
    })
    setWidth(1440)
    manager.adjustWindowsToViewport()
    expect(useWindowManager.getState().windows.get(id)?.position.x).toBe(520)
  })
})

describe('opening what is already open', () => {
  const start = () => {
    resetWindowManager()
    const manager = useWindowManager.getState()
    manager.registerApp({
      ...createFixedSizeApp('files'),
      getDocumentId: props => (typeof props.path === 'string' ? props.path : '/'),
      isSingleton: false,
    })
    const open = (props?: Record<string, unknown>, options?: LaunchAppOptions) =>
      manager.launchApp('files', props, options)?.id ?? ''
    return { manager, open }
  }
  const countWindows = () => useWindowManager.getState().windows.size

  it('brings the window of a folder back, also from the Dock', () => {
    const { manager, open } = start()
    const trash = open({ path: '/Trash' })
    const documents = open({ path: '/Documents' })
    expect(documents).not.toBe(trash)
    manager.minimizeWindow(trash)
    for (let press = 0; press < 3; press++) expect(open({ path: '/Trash' })).toBe(trash)
    expect(countWindows()).toBe(2)
    expect(useWindowManager.getState().focusedWindowId).toBe(trash)
    expect(useWindowManager.getState().windows.get(trash)?.state).toBe('normal')
  })

  it('goes by what a window shows now, not by what it was opened with', () => {
    const { manager, open } = start()
    const first = open({ path: '/Trash' })
    manager.setShownDocument(first, '/Documents')
    expect(open({ path: '/Documents' })).toBe(first)
    const second = open({ path: '/Trash' })
    expect(second).not.toBe(first)
    manager.setShownDocument(first)
    manager.closeWindow(second)
    expect(open({ path: '/Trash' })).toBe(first)
  })

  it('opens an app in its front window, and one more only when asked', () => {
    const { open } = start()
    open({ path: '/Trash' })
    const front = open({ path: '/Documents' })
    expect(open()).toBe(front)
    expect(countWindows()).toBe(2)
    expect(open({}, { isNewWindow: true })).not.toBe(front)
    expect(countWindows()).toBe(3)
  })
})
