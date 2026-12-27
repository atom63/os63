import { useShellSession } from '@atom63/os63'
import { WindowContent } from '@atom63/os63/windowing/components'
import { act, useState } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { CalculatorApp } from './calculator/calculator-app'
import type { FileSystemItem } from './finder/file-system'
import { useFileSelection } from './finder/components/use-file-selection'

const items: FileSystemItem[] = ['a', 'b', 'c'].map(id => ({
  id,
  name: id,
  path: `/${id}`,
  type: 'image',
}))

function Files() {
  const [selected, setSelected] = useState<ReadonlySet<string>>(
    () => new Set(items.map(item => item.id))
  )
  const { getItemProps, listProps, listRef, selectedIds } = useFileSelection({
    items,
    layout: 'list',
    onOpen: () => undefined,
    onSelectedIdsChange: setSelected,
    selectedIds: selected,
  })
  return (
    <>
      <output>{selectedIds.size}</output>
      <div {...listProps} ref={listRef}>
        {items.map(item => (
          <div key={item.id} {...getItemProps(item.id)}>
            {item.name}
          </div>
        ))}
      </div>
    </>
  )
}

let container: HTMLDivElement
let root: Root

function render(app: React.ReactNode, isFocused: boolean) {
  act(() => {
    root.render(
      <WindowContent
        isDragging={false}
        isFocused={isFocused}
        isResizing={false}
        windowState="normal"
      >
        {app}
      </WindowContent>
    )
  })
}

function press(init: KeyboardEventInit) {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init })
  act(() => {
    document.body.dispatchEvent(event)
  })
  return event
}

const text = (selector: string) => container.querySelector(selector)?.textContent

describe('app shortcuts follow window focus', () => {
  beforeEach(() => {
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    document.body.replaceChildren()
  })

  it('clears the selected files only while the Finder window is focused', () => {
    render(<Files />, false)
    press({ key: 'Escape' })
    expect(text('output')).toBe('3')

    render(<Files />, true)
    press({ key: 'Escape' })
    expect(text('output')).toBe('0')
  })

  // Select All is a command of Finder's Edit menu, so the list answers no key with a modifier.
  it("leaves Finder's commands to its menus", () => {
    render(<Files />, true)
    expect(press({ key: 'a', ctrlKey: true }).defaultPrevented).toBe(false)
    press({ key: 'Escape', altKey: true })
    expect(text('output')).toBe('3')
  })

  it('answers the arrows before anything in the window has the focus', () => {
    render(<Files />, true)
    press({ key: 'ArrowDown' })
    expect(document.activeElement?.textContent).toBe('b')
    expect(text('[aria-selected=true]')).toBe('b')
    expect(text('output')).toBe('1')
  })

  it('leaves the keys to the window in front while a file still has the focus', () => {
    render(<Files />, true)
    press({ key: 'ArrowDown' })
    const file = document.activeElement
    render(<Files />, false)
    expect(document.activeElement).toBe(file)
    for (const key of ['ArrowDown', 'c', 'Enter', '+']) {
      const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key })
      act(() => {
        file?.dispatchEvent(event)
      })
      expect(event.defaultPrevented).toBe(false)
    }
    expect(text('[aria-selected=true]')).toBe('b')
  })

  it('leaves the key that unlocks the screen to the lock screen', () => {
    act(() => useShellSession.setState({ phase: 'locked' }))
    render(<Files />, true)
    press({ key: 'Escape' })
    expect(text('output')).toBe('3')
    act(() => useShellSession.setState({ phase: 'desktop' }))
    press({ key: 'Escape' })
    expect(text('output')).toBe('0')
  })

  it('leaves the keys of a menu to the menu', () => {
    render(<Files />, true)
    const menu = document.createElement('div')
    menu.setAttribute('role', 'menu')
    const item = menu.appendChild(document.createElement('div'))
    document.body.append(menu)
    act(() => {
      item.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key: 'Escape' }))
    })
    expect(text('output')).toBe('3')
  })

  it('types into the calculator only while its window is focused', () => {
    render(<CalculatorApp appId="calculator" windowId="w" />, false)
    expect(press({ key: '7' }).defaultPrevented).toBe(false)
    expect(text('[data-slot=calculator-display]')).toBe('0')

    render(<CalculatorApp appId="calculator" windowId="w" />, true)
    press({ key: '7' })
    expect(text('[data-slot=calculator-display]')).toBe('7')
    // Ctrl or Command with a digit is a shortcut, such as the browser's zoom.
    expect(press({ key: '0', metaKey: true }).defaultPrevented).toBe(false)
    expect(text('[data-slot=calculator-display]')).toBe('7')
  })
})
