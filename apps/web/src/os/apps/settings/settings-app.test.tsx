import { usePersonalizationStore } from '@/stores/personalization-store'
import { useLocationStore } from '@/stores/location-store'
import { ThemeProvider } from '@/contexts/theme-context'
import {
  changeDockSettings,
  changeTaskbarSettings,
  DOCK_MAGNIFICATION_RANGE,
  useTaskbarSettings,
} from '@atom63/os63'
import { useWindowManager, WindowContent } from '@atom63/os63/windowing/components'
import { UIProvider } from '@atom63/ui-react'
import { listAppCommands } from '@atom63/ui-react/desktop'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsApp } from '.'
import { useRequestedSection } from './open-settings'

let root: Root
let windowId = ''
let width = 0
const resizeCallbacks = new Set<() => void>()

const settle = () => act(() => new Promise<void>(resolve => setTimeout(resolve, 50)))

const getCommands = () =>
  listAppCommands(useWindowManager.getState().windows.get(windowId)?.menus ?? [])

const run = async (id: string) => {
  act(() =>
    getCommands()
      .find(command => command.id === id)
      ?.run?.()
  )
  await settle()
}

function find(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector)
  if (!element) throw new Error(`Nothing on the page matches ${selector}`)
  return element
}

const getText = () => document.body.textContent ?? ''

/** Settings in a new window of this width. */
async function open(openWidth: number) {
  width = openWidth
  act(() =>
    root.render(
      <ThemeProvider>
        <UIProvider os="macos">
          <div data-window-frame>
            <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
              <SettingsApp appId="settings" windowId={windowId} />
            </WindowContent>
          </div>
        </UIProvider>
      </ThemeProvider>
    )
  )
  await settle()
}

async function resize(newWidth: number) {
  width = newWidth
  act(() => {
    for (const callback of resizeCallbacks) callback()
  })
  await settle()
}

const getRow = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('[data-section]')].find(row =>
    row.textContent.includes(name)
  )

const press = async (element: HTMLElement | undefined) => {
  if (!element) throw new Error('It is not on the page')
  act(() => {
    element.focus()
    element.click()
  })
  await settle()
}

describe('Settings', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        private readonly callback: () => void
        constructor(callback: () => void) {
          this.callback = callback
        }
        disconnect() {
          resizeCallbacks.delete(this.callback)
        }
        observe(target: Element) {
          if (target.matches('[data-window-frame]')) resizeCallbacks.add(this.callback)
        }
        unobserve() {}
      }
    )
    vi.stubGlobal('matchMedia', () => ({
      addEventListener() {},
      matches: false,
      removeEventListener() {},
    }))
    // jsdom has no layout: the window is as wide as the test says.
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => width)
    Element.prototype.scrollTo ??= () => {}
    Element.prototype.getAnimations ??= () => []
    localStorage.clear()
    usePersonalizationStore.getState().reset()
    const { launchApp, registerApp } = useWindowManager.getState()
    registerApp({ component: () => null, icon: 'appSettings', id: 'test', name: 'Test' } as never)
    windowId = launchApp('test')?.id ?? ''
    const container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    useWindowManager.getState().closeWindow(windowId)
    document.body.replaceChildren()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('has a page for every entry of the View menu, and no debug tools', async () => {
    await open(700)
    const pages = ['appearance', 'dock', 'wallpaper', 'location', 'atom63', 'about']
    const texts = ['Accent color', 'Magnification', 'Daybreak', 'City', 'Surface tint', 'Version']
    for (const [index, id] of pages.entries()) {
      await run(id)
      expect(getText()).toContain(texts[index])
    }
    expect(getCommands().some(command => command.id === 'debug')).toBe(false)
  })

  it('opens a page over the list in a narrow window, and takes the list out of reach', async () => {
    await open(360)
    await press(getRow('Location'))
    expect(getText()).toContain('Set the city from the time zone')
    expect(getRow('Location')?.closest('[inert]')).not.toBeNull()
  })

  it('keeps the page someone is on, as it is, when the window gets narrower or wider', async () => {
    await open(700)
    const mode = document.querySelector('[data-slot="swatch-token-control"]')
    expect(mode).not.toBeNull()
    await resize(360)
    expect(getRow('Appearance')?.closest('[inert]')).not.toBeNull()
    expect(document.querySelector('[data-slot="swatch-token-control"]')).toBe(mode)
    await resize(700)
    expect(document.querySelector('[data-slot="swatch-token-control"]')).toBe(mode)
  })

  // The window saves the scroll of the one element it found, so every page has to use it.
  it('scrolls every page in the same element, and starts a new page at its top', async () => {
    await open(360)
    const getViewport = () =>
      find('[data-window-slot="window-scroll-area"] [data-slot="scroll-area-viewport"]')
    const viewport = getViewport()
    const scrollTo = vi.spyOn(viewport, 'scrollTo')
    await run('atom63')
    expect(getViewport()).toBe(viewport)
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 })
  })

  it('keeps the shown city when it stops following the time zone', async () => {
    useLocationStore.getState().setCityId(null)
    await open(700)
    await run('location')
    await press(document.querySelector<HTMLElement>('[role="switch"]') ?? undefined)
    expect(useLocationStore.getState().cityId).not.toBeNull()
    await press(document.querySelector<HTMLElement>('[role="switch"]') ?? undefined)
    expect(useLocationStore.getState().cityId).toBeNull()
  })

  it('goes to the page Spotlight asks for, open or not', async () => {
    useRequestedSection.setState({ section: 'dock' })
    await open(360)
    expect(getText()).toContain('Magnification')
    act(() => useRequestedSection.setState({ section: 'about' }))
    await settle()
    expect(getText()).not.toContain('Magnification')
  })

  it('switches the desktop to Windows and back from the Atom63 page', async () => {
    usePersonalizationStore.getState().reset()
    useRequestedSection.setState({ section: 'atom63' })
    await open(800)
    const pick = async (name: string) => {
      const option = [...document.querySelectorAll<HTMLElement>('[role="radio"], button')].find(
        element => element.textContent.trim() === name
      )
      act(() => option?.click())
      await settle()
    }
    await pick('Windows')
    expect(usePersonalizationStore.getState()).toMatchObject({
      osSystem: 'windows',
      uiTheme: 'windows',
    })
    await pick('macOS')
    expect(usePersonalizationStore.getState()).toMatchObject({
      osSystem: 'macos',
      uiTheme: 'macos',
    })
  })

  it('offers the same themes on either system, and keeps the one picked when the system changes', async () => {
    useRequestedSection.setState({ section: 'atom63' })
    await open(800)
    const getTrigger = () => find('[data-slot="select-trigger"]')
    const getOptions = async () => {
      await press(getTrigger())
      return [...document.querySelectorAll<HTMLElement>('[role="option"]')]
    }
    const pick = async (name: string) => {
      await press((await getOptions()).find(({ textContent }) => textContent === name))
    }
    const setSystem = async (system: 'macos' | 'windows') => {
      act(() => usePersonalizationStore.getState().setOSSystem(system))
      await settle()
    }
    expect(getTrigger().textContent).toBe('Match system')
    await pick('Terminal')
    await setSystem('windows')
    expect(getTrigger().textContent).toBe('Terminal')
    expect((await getOptions()).map(({ textContent }) => textContent)).toEqual([
      'Match system',
      'Modern',
      'Aqua',
      'Retro',
      'Terminal',
    ])
    await press(getTrigger())
    await pick('Match system')
    expect(usePersonalizationStore.getState().uiTheme).toBe('windows')
    await setSystem('macos')
    expect(usePersonalizationStore.getState().uiTheme).toBe('macos')
  })

  it('says how large the Dock is, and when it does not magnify', async () => {
    useRequestedSection.setState({ section: 'dock' })
    await open(800)
    act(() => changeDockSettings({ magnification: DOCK_MAGNIFICATION_RANGE.min, size: 64 }))
    await settle()
    const values = [...document.querySelectorAll('input[type="range"]')].map(input =>
      input.getAttribute('aria-valuetext')
    )
    expect(values).toEqual(['64 px', 'Off'])
  })

  it('is laid out as Settings is on Windows: page names and a taskbar page that works', async () => {
    act(() => usePersonalizationStore.getState().setOSSystem('windows'))
    await open(500)
    const getHeading = () => find('h2').textContent
    expect(getRow('Personalization')).toBeDefined()
    await press(getRow('Taskbar'))
    expect(getHeading()).toBe('Taskbar')
    expect(getText()).not.toContain('Magnification')
    await press(document.querySelector<HTMLElement>('[role="switch"]') ?? undefined)
    expect(useTaskbarSettings.getState().showsSearch).toBe(false)
    act(() => changeTaskbarSettings({ showsSearch: true }))
    act(() => usePersonalizationStore.getState().setOSSystem('macos'))
  })

  it('brings back what a reset took', async () => {
    await open(700)
    act(() => usePersonalizationStore.getState().setRadiusScale('round'))
    await run('reset')
    expect(usePersonalizationStore.getState().radiusScale).toBe('theme')
    await run('undo')
    expect(usePersonalizationStore.getState().radiusScale).toBe('round')
  })
})
