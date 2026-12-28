import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FileNameField } from './file-name-field'

let container: HTMLDivElement
let root: Root
const onDone = vi.fn()

function show(name: string, isFolder = false) {
  act(() => root.render(<FileNameField isFolder={isFolder} name={name} onDone={onDone} />))
  const field = container.querySelector('input')
  if (!field) throw new Error('No field')
  return field
}

const press = (field: HTMLElement, key: string) =>
  act(() => {
    field.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key }))
  })

describe('editing a file name', () => {
  beforeEach(() => {
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
    onDone.mockReset()
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
  })

  it('selects the name without its extension, and the whole name of a folder', () => {
    const field = show('photo.old.png')
    expect(document.activeElement).toBe(field)
    expect([field.selectionStart, field.selectionEnd]).toEqual([0, 9])
    act(() => root.render(null))
    expect(show('v1.2', true).selectionEnd).toBe(4)
  })

  it('keeps the new name on Enter and on a press elsewhere, once', () => {
    const field = show('a.txt')
    field.value = 'b.txt'
    press(field, 'Enter')
    act(() => field.blur())
    expect(onDone.mock.calls).toEqual([['b.txt', true]])
  })

  it('brings the old name back on Escape', () => {
    const field = show('a.txt')
    field.value = 'b.txt'
    press(field, 'Escape')
    expect(onDone.mock.calls).toEqual([[null, true]])
  })

  it('takes the focus back when the menu that started it closes', () => {
    vi.useFakeTimers()
    const field = show('a.txt')
    act(() => field.blur())
    expect(onDone).not.toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(50))
    expect(document.activeElement).toBe(field)
    vi.useRealTimers()
  })
})
