import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useWindowManager } from '../../windowing'
import { getDockItemMenu } from '../desktop/dock/items/dock-item-menu'
import { getWindowMenu } from '../title-bar/menu-bar-menus'
import { buildLayers } from './build-layers'
import { countComponents, findParts } from './find-parts'
import { MadeOf } from './made-of'
import { useMadeOf } from './made-of-store'
import { placeLabels } from './place-labels'
import { readTokens, readVars } from './read-tokens'

type Box = [x: number, y: number, width: number, height: number]

/** Gives an element a place, which jsdom does not work out. */
function place(element: Element, [x, y, width, height]: Box) {
  element.getBoundingClientRect = () => new DOMRect(x, y, width, height)
}

function createFrame(id: string, html: string) {
  const frame = document.createElement('div')
  frame.dataset.windowFrame = ''
  frame.dataset.windowId = id
  frame.tabIndex = -1
  frame.innerHTML = html
  document.body.append(frame)
  place(frame, [0, 0, 400, 300])
  for (const element of frame.querySelectorAll<HTMLElement>('[data-box]')) {
    place(element, JSON.parse(`[${element.dataset.box}]`) as Box)
  }
  return frame
}

const names = (frame: HTMLElement) => findParts(frame).map(part => part.name)

afterEach(() => document.querySelectorAll('[data-window-frame]').forEach(node => node.remove()))

describe('findParts', () => {
  it('names the components in a window and leaves the rest out', () => {
    const frame = createFrame(
      'a',
      `<div class="a63-Window flex" data-box="0,0,400,300">
        <button class="a63-Button" data-box="10,10,30,30"></button>
        <span class="a63-Unheard" data-box="10,50,30,30"></span>
      </div>`
    )
    expect(names(frame)).toEqual(['Window', 'Button'])
  })

  it('counts the parts of a component without a root of its own once', () => {
    const frame = createFrame(
      'a',
      `<div class="a63-Select-trigger" data-box="0,0,90,30">
        <span class="a63-Select-icon" data-box="60,0,30,30"></span>
      </div>`
    )
    expect(names(frame)).toEqual(['Select'])
  })

  it('cuts a part at its scroll area and leaves out what is scrolled away or hidden', () => {
    const frame = createFrame(
      'a',
      `<div style="overflow: auto" data-box="0,0,400,100">
        <div class="a63-Card" data-box="0,80,400,100"></div>
        <div class="a63-Card" data-box="0,200,400,100"></div>
        <div class="a63-Label" style="visibility: hidden" data-box="0,0,40,20"></div>
      </div>`
    )
    const parts = findParts(frame)
    expect(parts.map(part => part.rect)).toEqual([{ height: 20, width: 400, x: 0, y: 80 }])
  })

  it('counts how often each one stands there', () => {
    const frame = createFrame(
      'a',
      `<i class="a63-Button" data-box="0,0,20,20"></i><i class="a63-Card" data-box="0,0,20,20"></i>
       <i class="a63-Button" data-box="30,0,20,20"></i>`
    )
    expect(countComponents(findParts(frame))).toEqual([
      { count: 2, name: 'Button' },
      { count: 1, name: 'Card' },
    ])
  })
})

describe('placeLabels', () => {
  it('names each component once, where the names do not cover each other', () => {
    const frame = createFrame(
      'a',
      `<div class="a63-Card" data-box="0,100,300,90"><i class="a63-Label" data-box="4,100,40,20"></i></div>
       <i class="a63-Label" data-box="0,200,40,20"></i><i class="a63-Card" data-box="0,260,40,20"></i>`
    )
    const [card, , label] = findParts(frame)
    expect([...placeLabels(findParts(frame))]).toEqual([card?.element, label?.element])
  })
})

describe('buildLayers', () => {
  it('shows each part in the layer of its depth, and nowhere else', () => {
    const frame = createFrame(
      'a',
      `<div class="a63-Window" data-slot="window" data-box="0,0,400,300">
        <div class="a63-Toolbar" data-box="0,80,400,40">
          <button class="a63-Button" data-box="10,90,30,30"></button>
        </div>
        <i data-slot="window-controls"></i>
      </div>`
    )
    const source = frame.querySelector<HTMLElement>('[data-slot="window"]')
    if (!source) throw new Error('no window')
    const layers = buildLayers(source, findParts(frame))
    const read = (element: HTMLElement) =>
      [element, ...element.querySelectorAll<HTMLElement>('[class]')].map(
        part => part.style.visibility
      )
    expect(layers.map(layer => read(layer.element))).toEqual([
      // What lies in a hidden part is left out.
      ['visible', 'hidden'],
      ['hidden', 'visible', 'hidden'],
      ['hidden', 'hidden', 'visible'],
    ])
    // A sidebar of full height would hide them in the layer of the window.
    expect(
      layers.map(
        ({ element }) =>
          element.querySelector<HTMLElement>('[data-slot="window-controls"]')?.style.visibility
      )
    ).toEqual(['hidden', 'hidden', 'visible'])
    expect(source.style.visibility).toBe('')
  })
})

describe('readTokens', () => {
  const sheet = document.createElement('style')
  beforeEach(() => {
    sheet.textContent = `
      .a63-Button { color: var(--a63-text-primary); border-radius: var(--a63-radius-default) }
      .a63-Button[data-tone='danger'] { color: var(--a63-action-danger) }
      .a63-Button-icon { background: var(--set, var(--a63-text-secondary)) }
      .a63-Card { color: var(--a63-text-tertiary) }`
    document.head.append(sheet)
    return () => sheet.remove()
  })

  it('lists what this very part uses, not every variant or what stands beside it', () => {
    const frame = createFrame(
      'a',
      `<div class="a63-Card"><button class="a63-Button"><i class="a63-Button-icon"></i></button></div>`
    )
    const button = frame.querySelector('button')
    if (!button) throw new Error('no button')
    expect(readTokens(button, 'Button')).toEqual([
      '--a63-text-primary',
      '--a63-text-secondary',
      '--a63-radius-default',
    ])
    button.dataset.tone = 'danger'
    expect(readTokens(button, 'Button')).toContain('--a63-action-danger')
  })

  it('counts a fallback only where the property before it is empty', () => {
    const css = 'color: var(--a, var(--b, rgb(1 2 3))); fill: var(--c)'
    expect(readVars(css, name => name === '--a')).toEqual(['--a', '--c'])
    expect(readVars(css, () => false)).toEqual(['--a', '--b', '--c'])
  })
})

describe('MadeOf', () => {
  let windowId = ''

  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({ addEventListener() {}, removeEventListener() {} }))
    vi.stubGlobal(
      'ResizeObserver',
      class {
        disconnect() {}
        observe() {}
      }
    )
    useMadeOf.getState().close()
    useWindowManager.setState({ focusedWindowId: null, isOverviewOpen: false, windows: new Map() })
    const manager = useWindowManager.getState()
    for (const id of ['notes', 'finder']) {
      manager.registerApp({
        component: () => null,
        description: id,
        icon: 'appWindow',
        id,
        name: id === 'notes' ? 'Notes' : 'Finder',
      })
    }
    windowId = manager.launchApp('notes')?.id ?? ''
    createFrame(windowId, '<button class="a63-Button" data-box="10,10,30,30"></button>')
  })
  afterEach(() => vi.unstubAllGlobals())

  /** A window that can be taken apart: one component in another. */
  function fillWindow() {
    const frame = document.querySelector<HTMLElement>('[data-window-frame]')
    if (!frame) throw new Error('no window')
    frame.innerHTML =
      '<div data-slot="window" class="a63-Window"><button class="a63-Button"></button></div>'
    for (const element of frame.querySelectorAll('*')) place(element, [0, 0, 400, 300])
    return frame
  }

  /** Through the Window menu, as a person does. */
  async function openFromMenu() {
    render(<MadeOf />)
    const window = useWindowManager.getState().windows.get(windowId) ?? null
    const item = getWindowMenu(window, []).items.find(
      row => row !== 'separator' && row.id === 'made-of'
    )
    if (!item || item === 'separator' || 'items' in item) throw new Error('no menu item')
    act(() => item.run?.())
    return screen.findByRole('dialog', { name: 'What Notes is made of' })
  }

  it('goes from the window to a component and its docs in two steps', async () => {
    await openFromMenu()
    await userEvent.click(screen.getByRole('button', { name: 'Button' }))
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Button'))
    const link = screen.getByRole('link', { name: /Open documentation/ })
    expect(link.getAttribute('href')).toBe('https://system.atom63.io/components/button')
  })

  it('goes back and then away on Escape, which the window does not hear', async () => {
    const heard = vi.fn()
    document.body.addEventListener('keydown', heard)
    await openFromMenu()
    await userEvent.click(screen.getByRole('button', { name: 'Button' }))
    await userEvent.keyboard('{Escape}')
    expect(screen.queryByRole('button', { name: 'All components' })).toBeNull()
    await userEvent.keyboard('{Escape}')
    expect(useMadeOf.getState().windowId).toBeNull()
    await waitFor(() =>
      expect(document.activeElement?.getAttribute('data-window-id')).toBe(windowId)
    )
    expect(heard).not.toHaveBeenCalled()
    document.body.removeEventListener('keydown', heard)
  })

  it('leaves Escape to what opened on top of it', async () => {
    await openFromMenu()
    render(
      <div role="dialog">
        <input aria-label="Search" />
      </div>
    )
    act(() => screen.getByRole('textbox', { name: 'Search' }).focus())
    await userEvent.keyboard('{Escape}')
    expect(useMadeOf.getState().windowId).toBe(windowId)
  })

  it('opens from the taskbar on Windows, which has no Window menu', () => {
    const options = { appId: 'notes', getLaunchOrigin: () => undefined, launch: () => {} }
    const find = (variant: 'dock' | 'taskbar') =>
      getDockItemMenu({ ...options, variant }).find(
        row => row !== 'separator' && row.id === 'made-of'
      )
    expect(find('dock')).toBeUndefined()
    const row = find('taskbar')
    if (row && row !== 'separator' && !('items' in row)) row.run?.()
    expect(useMadeOf.getState().windowId).toBe(windowId)
  })

  it('takes the window apart again only when something in it changes', async () => {
    const frame = fillWindow()
    await openFromMenu()
    const readLayer = () =>
      document.querySelector('[data-slot="made-of-layer"] > [aria-hidden] > *')
    const layer = readLayer()
    expect(layer).not.toBeNull()
    // It measures once more when the window has settled.
    await new Promise(resolve => setTimeout(resolve, 500))
    expect(readLayer()).toBe(layer)
    act(() => frame.querySelector('button')?.append('Save'))
    await waitFor(() => expect(readLayer()).not.toBe(layer))
  })

  it('names the parts when the slider is used before they have come apart', async () => {
    fillWindow()
    await openFromMenu()
    const readName = () => document.querySelector('[data-made-of-part="Button"] > span')?.className
    expect(readName()).toContain('opacity-0')
    act(() => screen.getByRole('slider').focus())
    await userEvent.keyboard('{Home}{ArrowRight}')
    expect(readName()).not.toContain('opacity-0')
  })

  it('goes away when another window comes to the front', async () => {
    await openFromMenu()
    act(() => void useWindowManager.getState().launchApp('finder'))
    await waitFor(() => expect(useMadeOf.getState().windowId).toBeNull())
  })
})
