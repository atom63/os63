import {
  createVfsFolder,
  getVfsItemById,
  getVfsItemByPath,
  renameVfsItem,
  resetVfs,
  trashVfsItems,
} from '@/services/vfs'
import { useWindowManager, WindowContent } from '@atom63/os63/windowing/components'
import { UIProvider } from '@atom63/ui-react'
import { listAppCommands } from '@atom63/ui-react/desktop'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startFileDrag } from '@/os/files/file-drag'
import { appMetadata } from '@/config/apps.metadata'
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

/** Finder in a new window of this width. */
async function open(width: number) {
  const frame = (element: HTMLElement | null) => {
    if (element) element.getBoundingClientRect = () => new DOMRect(0, 0, width, 600)
  }
  act(() =>
    root.render(
      <UIProvider key={width} os="macos">
        <div data-window-frame ref={frame}>
          <WindowContent isDragging={false} isFocused isResizing={false} windowState="normal">
            <FinderApp appId="finder" windowId={windowId} />
          </WindowContent>
        </div>
      </UIProvider>
    )
  )
  await settle()
}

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
    vi.stubGlobal('matchMedia', () => ({
      addEventListener() {},
      matches: false,
      removeEventListener() {},
    }))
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
    await open(900)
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
    // It is a window, with the window's corner and title bar.
    expect(getPanel()?.getAttribute('data-slot')).toBe('quick-look')
    expect(getPanel()?.classList.contains('a63-Window')).toBe(true)
    expect(getPanel()?.textContent).toContain('Daybreak Light.webp')

    await press(document.activeElement, 'ArrowRight')
    expect(getPanel()?.textContent).toContain('Daybreak Dark.webp')
    expect(isSelected('Daybreak Dark')).toBe(true)

    await press(document.activeElement, ' ')
    expect(getPanel()).toBeNull()
  })

  describe('in columns', () => {
    const add = (folderId: string, name: string) => {
      const id = createVfsFolder(folderId)?.id ?? ''
      renameVfsItem(id, name)
      return id
    }
    const column = (name: string) => find(`[role="listbox"][aria-label="${name}"]`)
    const pressOn = (target: Element, type = 'mousedown', button = 0) =>
      send(target, new MouseEvent(type, { bubbles: true, button, cancelable: true }))
    const getPath = (id: string) => getVfsItemById(id)?.path
    let trip = ''
    let keep = ''

    beforeEach(async () => {
      act(() => {
        trip = add('documents', 'Trip')
        keep = add(trip, 'Keep')
      })
      await run('as-columns')
      await mouse('Documents', 'mousedown')
      await mouse('Trip', 'mousedown')
    })

    it('acts on the folder that was pressed last, also when it was marked already', async () => {
      await mouse('Keep', 'mousedown')
      await mouse('Trip', 'mousedown')
      await run('trash')
      expect(getPath(trip)).toBe('/Trash/Trip')
    })

    it.each([
      ['a press', 'mousedown', 0],
      ['a right click', 'contextmenu', 2],
    ])('makes a new folder in the empty column after %s on it', async (_, type, button) => {
      await mouse('Keep', 'mousedown')
      await pressOn(column('Keep'), type, button)
      await run('new-folder')
      expect(getVfsItemByPath('/Documents/Trip/Keep/untitled folder')).not.toBeNull()
    })

    it('puts files in the folder of the column they are dropped on', async () => {
      let song = ''
      act(() => void (song = add('desktop', 'Song')))
      const data = new Map<string, string>()
      const dataTransfer = {
        setData: (type: string, value: string) => data.set(type, value),
        get types() {
          return [...data.keys()]
        },
      }
      const drag = (type: string) =>
        Object.assign(new Event(type, { bubbles: true, cancelable: true }), { dataTransfer })
      startFileDrag(drag('dragstart') as never, [song])
      await send(column('Trip'), drag('dragover'))
      await send(column('Trip'), drag('drop'))
      expect(getPath(song)).toBe('/Documents/Trip/Song')
    })

    it('keeps the new name when the press after it closes the column', async () => {
      await mouse('Keep', 'mousedown')
      await run('rename')
      const field = find('input[aria-label="Name of Keep"]') as HTMLInputElement
      field.value = 'Kept'
      act(() => void window.dispatchEvent(new Event('pointerdown')))
      await mouse('Pictures', 'mousedown')
      expect(getPath(keep)).toBe('/Documents/Trip/Kept')
      expect(isSelected('Pictures')).toBe(true)
    })

    it('stays with a folder that the press gave its new name', async () => {
      await run('rename')
      const field = find('input[aria-label="Name of Trip"]') as HTMLInputElement
      field.value = 'Holiday'
      act(() => void window.dispatchEvent(new Event('pointerdown')))
      await mouse('Keep', 'mousedown')
      expect(getPath(keep)).toBe('/Documents/Holiday/Keep')
      expect(isSelected('Keep')).toBe(true)
    })
  })

  it('takes the files out of reach under the preview of a narrow window, until Escape', async () => {
    await open(400)
    await mouse('Documents', 'mousedown')
    await run('get-info')
    expect(file('Documents')?.closest('[inert]')).not.toBeNull()
    await press(document.body, 'Escape')
    expect(document.querySelector('aside[aria-label="Preview"]')).toBeNull()
    expect(isSelected('Documents')).toBe(true)
  })

  // On a phone a tap only marked a folder, and nothing said that it takes two to open it.
  it('opens a folder with one tap on a phone, and not with a held one', async () => {
    vi.stubGlobal('innerWidth', 390)
    await open(390)
    await run('as-grid')
    const tap = async (name: string, heldFor: number) => {
      const down = new MouseEvent('pointerdown', { bubbles: true })
      const click = new MouseEvent('click', { bubbles: true })
      Object.defineProperty(click, 'timeStamp', { value: down.timeStamp + heldFor })
      await send(file(name), down)
      await send(file(name), click)
    }
    await tap('Pictures', 700)
    expect(file('Pictures')).toBeDefined()
    await tap('Pictures', 80)
    expect(file('Pictures')).toBeUndefined()
  })

  it('leaves the search when it goes back', async () => {
    await open(400)
    await mouse('Documents', 'dblclick')
    await run('find')
    const field = find('input[type="search"], [role="searchbox"]') as HTMLInputElement
    const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set
    setValue?.call(field, 'day')
    await send(field, new Event('input', { bubbles: true }))
    expect(file('Daybreak Light')).toBeDefined()
    await run('back')
    expect(file('Daybreak Light')).toBeUndefined()
    expect(file('Documents')).toBeDefined()
  })

  it('does not open Quick Look again by itself after its file went away', async () => {
    let first = ''
    act(() => {
      first = createVfsFolder('documents')?.id ?? ''
      renameVfsItem(first, 'First')
      createVfsFolder('documents')
    })
    await mouse('Documents', 'dblclick')
    await mouse('First', 'mousedown')
    await run('quick-look')
    expect(getPanel()).not.toBeNull()
    act(() => void trashVfsItems([first]))
    await settle()
    await mouse('untitled folder', 'mousedown')
    expect(getPanel()).toBeNull()
  })

  it('says which folder it shows, until it goes away', async () => {
    const getShown = () => useWindowManager.getState().shownDocuments.get(windowId)
    expect(getShown()).toBe('/')
    await mouse('Documents', 'dblclick')
    expect(getShown()).toBe('/Documents')
    act(() => root.render(null))
    expect(getShown()).toBeUndefined()
  })

  it('opens one more window only from New Window', async () => {
    const { apps, closeWindow, launchApp, registerApp } = useWindowManager.getState()
    const finder = appMetadata.find(({ id }) => id === 'finder')
    registerApp({ ...finder, component: () => null } as never)
    const getIds = () =>
      [...useWindowManager.getState().windows.values()]
        .filter(({ appId }) => appId === 'finder')
        .map(({ id }) => id)
    for (let press = 0; press < 3; press++) launchApp('finder', { path: '/Trash' })
    expect(getIds()).toHaveLength(1)
    await run('new-window')
    expect(getIds()).toHaveLength(2)
    getIds().forEach(closeWindow)
    useWindowManager.setState({ apps })
  })
})
