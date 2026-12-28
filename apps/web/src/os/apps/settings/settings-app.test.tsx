import { usePersonalizationStore } from '@/stores/personalization-store'
import { useLocationStore } from '@/stores/location-store'
import { ThemeProvider } from '@/contexts/theme-context'
import { useWindowManager, WindowContent } from '@atom63/os63/windowing/components'
import { UIProvider } from '@atom63/ui-react'
import { listAppCommands } from '@atom63/ui-react/desktop'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SettingsApp } from '.'

let root: Root
let windowId = ''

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

const getText = () => document.body.textContent ?? ''

/** Settings in a new window of this width. */
async function open(width: number) {
  const frame = (element: HTMLElement | null) => {
    if (element) Object.defineProperty(element, 'offsetWidth', { value: width })
  }
  act(() =>
    root.render(
      <ThemeProvider>
        <UIProvider key={width} os="macos">
          <div data-window-frame ref={frame}>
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
        disconnect() {}
        observe() {}
        unobserve() {}
      }
    )
    vi.stubGlobal('matchMedia', () => ({
      addEventListener() {},
      matches: false,
      removeEventListener() {},
    }))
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
  })

  it('has a page for every entry of the View menu, and no debug tools', async () => {
    await open(700)
    const pages = ['appearance', 'wallpaper', 'location', 'atom63', 'about']
    const texts = ['Accent color', 'Daybreak', 'City', 'Surface tint', 'Version']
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

  it('keeps the shown city when it stops following the time zone', async () => {
    useLocationStore.getState().setCityId(null)
    await open(700)
    await run('location')
    await press(document.querySelector<HTMLElement>('[role="switch"]') ?? undefined)
    expect(useLocationStore.getState().cityId).not.toBeNull()
    await press(document.querySelector<HTMLElement>('[role="switch"]') ?? undefined)
    expect(useLocationStore.getState().cityId).toBeNull()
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
