import { act, useEffect, type MouseEvent as ReactMouseEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import type { Window } from '../../../core/types'
import { useDragResize } from './use-drag-resize'

const calculator = {
  id: 'calculator',
  isResizable: true,
  position: { x: 0, y: 0 },
  size: { width: 400, height: 300 },
  state: 'normal',
} as Window

function focusable(): HTMLDivElement {
  const element = document.createElement('div')
  element.tabIndex = -1
  document.body.append(element)
  return element
}

type StartResize = ReturnType<typeof useDragResize>['handleMouseDownResize']

function Probe({
  frame,
  onReady,
}: {
  frame: HTMLDivElement
  onReady: (start: StartResize) => void
}) {
  const { handleMouseDownResize } = useDragResize({
    window: calculator,
    windowRef: { current: frame },
    onMove: vi.fn(),
    onResize: vi.fn(),
    onMaximize: vi.fn(),
    onSnap: vi.fn(),
    onFocus: vi.fn(),
    isMobile: false,
  })
  useEffect(() => {
    onReady(handleMouseDownResize)
  })
  return null
}

it('takes the focus from the window behind when a resize starts', () => {
  const note = focusable()
  const frame = focusable()
  let startResize: StartResize | undefined
  const root = createRoot(document.createElement('div'))
  act(() => root.render(<Probe frame={frame} onReady={start => (startResize = start)} />))
  note.focus()

  const press = new MouseEvent('mousedown', { cancelable: true })
  act(() => startResize?.(press as unknown as ReactMouseEvent, 'se'))

  expect(press.defaultPrevented).toBe(true)
  expect(document.activeElement).toBe(frame)

  act(() => root.unmount())
  note.remove()
  frame.remove()
})
