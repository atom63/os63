import { resetVfs } from '@/services/vfs'
import { useWindowManager, WindowContent } from '@atom63/os63/windowing/components'
import { UIProvider } from '@atom63/ui-react'
import { listAppCommands } from '@atom63/ui-react/desktop'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FinderApp } from './finder-app'

let root: Root
let windowId = ''

/** What is on the page once effects, frames and lazy parts have run. */
const settle = () => act(() => new Promise<void>(resolve => setTimeout(resolve, 50)))

const run = async (id: string) => {
  const menus = useWindowManager.getState().windows.get(windowId)?.menus ?? []
  act(() =>
    listAppCommands(menus)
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

const file = (name: string) => {
  const options = [...document.querySelectorAll<HTMLElement>('[role="option"]')]
  return options.find(option => option.textContent?.includes(name))
}

async function send(target: Element | null | undefined, event: Event) {
  if (!target) throw new Error('The file is not on the page')
  act(() => void target.dispatchEvent(event))
  await settle()
}

const press = (target: Element | null | undefined, key: string) =>
  send(target, new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key }))
const mouse = (name: string, type: string) =>
  send(file(name), new MouseEvent(type, { bubbles: true, cancelable: true }))
const isSelected = (name: string) => file(name)?.getAttribute('aria-selected') === 'true'
const getPanel = () => document.querySelector('[role="dialog"]')

describe('Finder', () => {
  beforeEach(async () => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect() {}
        observe() {}
        unobserve() {}
      }
    )
    Element.prototype.scrollTo ??= () => {}
    Element.prototype.getAnimations ??= () => []
    localStorage.clear()
    resetVfs()
    const { launchApp, registerApp } = useWindowManager.getState()
    registerApp({ component: () => null, icon: 'appFinder', id: 'test', name: 'Test' } as never)
    windowId = launchApp('test')?.id ?? ''
    const container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
    act(() =>
      root.render(
        <UIProvider os="macos">
          <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
            <FinderApp appId="finder" windowId={windowId} />
          </WindowContent>
        </UIProvider>
      )
    )
    await settle()
  })

  afterEach(() => {
    act(() => root.unmount())
    useWindowManager.getState().closeWindow(windowId)
    document.body.replaceChildren()
    vi.unstubAllGlobals()
  })

  it('walks through the columns with the arrow keys, and shows the file it stops at', async () => {
    await run('as-columns')
    await mouse('Pictures', 'mousedown')
    expect(find('[role="listbox"][aria-label="Pictures"]')).toBeTruthy()

    await press(file('Pictures'), 'ArrowRight')
    expect(isSelected('Daybreak Light')).toBe(true)
    expect(find('aside[aria-label="Preview"]').textContent).toContain('WEBP image')

    await press(file('Daybreak Light'), 'ArrowLeft')
    expect(isSelected('Daybreak Light')).toBe(false)
    expect(isSelected('Pictures')).toBe(true)
  })

  it('looks at a file with Space, goes on to the next, and closes with Space', async () => {
    await mouse('Pictures', 'dblclick')
    await mouse('Daybreak Light', 'mousedown')
    await press(file('Daybreak Light'), ' ')
    expect(getPanel()?.textContent).toContain('Daybreak Light.webp')

    await press(document.activeElement, 'ArrowRight')
    expect(getPanel()?.textContent).toContain('Daybreak Dark.webp')
    expect(isSelected('Daybreak Dark')).toBe(true)

    await press(document.activeElement, ' ')
    expect(getPanel()).toBeNull()
  })
})
