import {
  FocusedWindowShortcuts,
  useWindowManager,
  WindowContent,
} from '@atom63/os63/windowing/components'
import { listAppCommands } from '@atom63/ui-react/desktop'
import { act, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CalculatorApp } from './calculator/calculator-app'
import { NotesApp } from './notes/notes-app'
import { PictureViewer } from './picture-viewer/picture-viewer'

let container: HTMLDivElement
let root: Root
let windowId: string

/** Opens a window in front that holds the app, with the desktop's shortcuts beside it. */
function open(app: (windowId: string) => ReactNode) {
  act(() => {
    root.render(
      <>
        <FocusedWindowShortcuts />
        <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
          {app(windowId)}
        </WindowContent>
      </>
    )
  })
}

const commands = () =>
  listAppCommands(useWindowManager.getState().windows.get(windowId)?.menus ?? [])

function press(init: KeyboardEventInit) {
  act(() => {
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })
    )
  })
}

describe('app menus', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect() {}
        observe() {}
      }
    )
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
    const { launchApp, registerApp } = useWindowManager.getState()
    registerApp({ component: () => null, icon: 'appFinder', id: 'test', name: 'Test' } as never)
    windowId = launchApp('test')?.id ?? ''
  })

  afterEach(() => {
    act(() => root.unmount())
    useWindowManager.getState().closeWindow(windowId)
    document.body.replaceChildren()
    vi.unstubAllGlobals()
  })

  it.each([
    ['calculator', (id: string) => <CalculatorApp appId="calculator" windowId={id} />],
    ['notes', (id: string) => <NotesApp appId="notes" windowId={id} />],
    ['empty preview', (id: string) => <PictureViewer appId="preview" windowId={id} />],
    ['preview', (id: string) => <PictureViewer appId="preview" images={['/a']} windowId={id} />],
  ])('closes the %s window from its File menu', (_name, app) => {
    open(app)
    const close = commands().find(({ id }) => id === 'close')
    expect(close?.path).toEqual(['File'])
    act(() => close?.run?.())
    expect(useWindowManager.getState().windows.has(windowId)).toBe(false)
  })

  it('moves one picture per key, and says when there is none left', () => {
    open(id => <PictureViewer appId="preview" images={['/a', '/b', '/c']} windowId={id} />)
    press({ key: 'ArrowRight' })
    expect(container.textContent).toContain('2 / 3')
    press({ key: 'ArrowRight' })
    expect(commands().find(({ id }) => id === 'next')?.disabled).toBe(true)
  })

  it('draws a picture at its own size, so the zoom percentage is true', () => {
    open(id => <PictureViewer appId="preview" images={['/a']} windowId={id} />)
    const picture = container.querySelector('img')
    if (!picture) throw new Error('No picture')
    Object.defineProperties(picture, {
      naturalHeight: { value: 2160 },
      naturalWidth: { value: 3840 },
    })
    act(() => {
      picture.dispatchEvent(new Event('load'))
    })
    expect([picture.width, picture.height]).toEqual([3840, 2160])
  })

  it('leaves every key to the lock screen', () => {
    act(() => {
      root.render(
        <>
          <FocusedWindowShortcuts enabled={false} />
          <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
            <NotesApp appId="notes" windowId={windowId} />
          </WindowContent>
        </>
      )
    })
    const heard: string[] = []
    const listen = (event: KeyboardEvent) => heard.push(event.key)
    window.addEventListener('keydown', listen)
    press({ ctrlKey: true, key: 'f' })
    window.removeEventListener('keydown', listen)
    expect(heard).toEqual(['f'])
  })

  it('keeps a key its menus took from a listener of a package in the app', () => {
    open(id => <NotesApp appId="notes" windowId={id} />)
    const heard: string[] = []
    const listen = (event: KeyboardEvent) => heard.push(event.key)
    window.addEventListener('keydown', listen)
    press({ ctrlKey: true, key: 'f' })
    press({ key: 'x' })
    window.removeEventListener('keydown', listen)
    expect(heard).toEqual(['x'])
  })

  it('finds a note from the keyboard', () => {
    open(id => <NotesApp appId="notes" windowId={id} />)
    press({ ctrlKey: true, key: 'f' })
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Search notes')
  })
})
