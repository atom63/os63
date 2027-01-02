import type { AgentGate } from './gate'
import { agentPointer, placeAgentPointer } from './pointer'
import type { AgentHands, ScreenPoint } from './types'

/** A longer way takes longer, but never so long that it bores. */
const MIN_GLIDE_MS = 260
const MAX_GLIDE_MS = 760
const PRESS_MS = 110
/** Writing takes about this long in all, however long the text. */
const MAX_WRITING_MS = 3200
const KEY_MS = 34

const nextFrame = () => new Promise<number>(resolve => requestAnimationFrame(resolve))
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)
const prefersStillness = () =>
  globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

const getCenter = (element: Element): ScreenPoint => {
  const { height, left, top, width } = element.getBoundingClientRect()
  return { x: left + width / 2, y: top + height / 2 }
}

/** A radio or a switch often has its real input hidden behind what is drawn. */
function getTarget(element: Element): Element {
  const { height, width } = element.getBoundingClientRect()
  if (height > 4 && width > 4) return element
  return element.closest('label') ?? element.parentElement ?? element
}

const at = ({ x, y }: ScreenPoint): Element | null => document.elementFromPoint?.(x, y) ?? null

/** Sends what a mouse sends. The events are not trusted, which is how the desktop tells the two apart. */
function send(target: EventTarget, type: string, { x, y }: ScreenPoint, buttons = 0): void {
  const init: PointerEventInit = {
    bubbles: true,
    button: 0,
    buttons,
    cancelable: true,
    clientX: x,
    clientY: y,
    composed: true,
    detail: /down|up|click/.test(type) ? 1 : 0,
    isPrimary: true,
    pointerId: 1,
    pointerType: 'mouse',
  }
  const isPointer = type.startsWith('pointer') && typeof PointerEvent === 'function'
  target.dispatchEvent(isPointer ? new PointerEvent(type, init) : new MouseEvent(type, init))
}

/** Where the next letter goes, or what it will replace. A range follows its place while the person edits around it. */
function readCaret(element: HTMLElement): { restore: () => void } {
  if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
    const { selectionEnd: end, selectionStart: start } = element
    return {
      restore: () => {
        if (start !== null) element.setSelectionRange(start, end)
      },
    }
  }
  const selection = document.getSelection()
  const range = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null
  return {
    restore: () => {
      if (range && element.contains(range.startContainer)) {
        const { endContainer, endOffset, startContainer, startOffset } = range
        selection?.setBaseAndExtent(startContainer, startOffset, endContainer, endOffset)
        return
      }
      selection?.selectAllChildren(element)
      selection?.collapseToEnd()
    },
  }
}

/** Under the end of what is written, where the pointer and its label cover none of it. */
function getPlaceUnderCaret(element: HTMLElement): ScreenPoint | null {
  const selection = document.getSelection()
  if (!selection?.rangeCount || !element.contains(selection.focusNode)) return null
  const caret = selection.getRangeAt(0).getBoundingClientRect?.()
  // An empty line has no caret to measure, only its own box.
  const line =
    selection.focusNode instanceof Element ? selection.focusNode.getBoundingClientRect() : null
  const box = caret?.height ? caret : line
  return box ? { x: (caret?.height ? box.right : box.left) + 6, y: box.bottom + 2 } : null
}

export function createHands(gate: AgentGate): AgentHands {
  let hovered: Element | null = null

  const hover = (point: ScreenPoint) => {
    const element = at(point)
    if (element !== hovered) {
      if (hovered?.isConnected) {
        send(hovered, 'pointerout', point)
        send(hovered, 'mouseout', point)
      }
      if (element) {
        send(element, 'pointerover', point)
        send(element, 'mouseover', point)
      }
      hovered = element
    }
    if (!element) return
    send(element, 'pointermove', point)
    send(element, 'mousemove', point)
  }

  /** Brings the pointer to a place that may itself be moving. */
  const glide = async (to: () => ScreenPoint, onMove: (point: ScreenPoint) => void) => {
    await gate.pass()
    if (prefersStillness()) {
      placeAgentPointer(to())
      onMove(to())
      await gate.wait(PRESS_MS)
      return
    }
    let from = { x: agentPointer.x.get(), y: agentPointer.y.get() }
    let start = performance.now()
    for (;;) {
      await nextFrame()
      if (gate.isHeld || gate.signal.aborted) {
        await gate.pass()
        from = { x: agentPointer.x.get(), y: agentPointer.y.get() }
        start = performance.now()
      }
      const end = to()
      const distance = Math.hypot(end.x - from.x, end.y - from.y)
      const duration = Math.min(MAX_GLIDE_MS, MIN_GLIDE_MS + distance * 0.5)
      const t = distance < 1 ? 1 : Math.min(1, (performance.now() - start) / duration)
      const way = easeInOut(t)
      // A hand moves in a slight bow, not along a ruler.
      const bow = Math.sin(Math.PI * way) * Math.min(28, distance * 0.06)
      const point = {
        x: from.x + (end.x - from.x) * way - ((end.y - from.y) / (distance || 1)) * bow,
        y: from.y + (end.y - from.y) * way + ((end.x - from.x) / (distance || 1)) * bow,
      }
      placeAgentPointer(point)
      onMove(point)
      if (t === 1) return
    }
  }

  /** Holds the button down until `end`, or until the person comes in: nobody wants a window stuck to their mouse. */
  const hold = (handle: EventTarget, releaseOn: EventTarget, from: ScreenPoint) => {
    let last = from
    let isDown = true
    let isInterrupted = false
    const end = () => {
      stopListening()
      if (!isDown) return
      isDown = false
      agentPointer.isPressed.set(false)
      send(releaseOn, 'pointerup', last)
      send(releaseOn, 'mouseup', last)
    }
    const stopListening = gate.onInterrupt(() => {
      isInterrupted = true
      end()
    })
    agentPointer.isPressed.set(true)
    send(handle, 'pointerdown', from, 1)
    send(handle, 'mousedown', from, 1)
    return {
      end,
      moveTo: (place: ScreenPoint) => {
        last = place
      },
      wasInterrupted: () => isInterrupted,
    }
  }

  const point = async (element: Element) => {
    await gate.pass()
    if (!element.isConnected) throw new Error('It is no longer there')
    const target = getTarget(element)
    target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    await glide(() => getCenter(target), hover)
  }

  return {
    point,

    click: async (element, beforeClick) => {
      for (;;) {
        await point(element)
        await gate.wait(60)
        const target = getTarget(element)
        const place = getCenter(target)
        const hit = at(place)
        if (hit && !target.contains(hit) && !hit.contains(target)) {
          throw new Error('Something else is in front of it')
        }
        // Where a person's press would land, so that what is drawn on top of the control gets it too.
        const pressed = hit && target.contains(hit) ? hit : element
        beforeClick?.()
        const press = hold(pressed, pressed, place)
        // An untrusted press moves no focus. The ring is for people on a keyboard.
        const focusable = element.closest<HTMLElement>(
          'a[href], button, input, textarea, [contenteditable="true"], [tabindex]'
        )
        focusable?.focus({ focusVisible: false, preventScroll: true } as FocusOptions)
        try {
          await gate.wait(PRESS_MS)
        } finally {
          press.end()
        }
        // The person came in between, so this press was none. It starts over.
        if (press.wasInterrupted()) continue
        if (pressed.isConnected) send(pressed, 'click', place)
        return
      }
    },

    drag: async (handle, from, to) => {
      await glide(() => from, hover)
      const press = hold(handle, document, from)
      try {
        // The window listens on the document once it has rendered the press.
        await nextFrame()
        await nextFrame()
        await glide(to, place => {
          if (press.wasInterrupted()) return
          press.moveTo(place)
          send(document, 'pointermove', place, 1)
          send(document, 'mousemove', place, 1)
        })
        await gate.wait(140)
      } finally {
        press.end()
      }
      return !press.wasInterrupted()
    },

    type: async (text, element) => {
      const letters = [...text]
      const size = Math.max(1, Math.ceil((letters.length * KEY_MS) / MAX_WRITING_MS))
      const isField = element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement
      const followCaret = () => {
        const place = isField ? null : getPlaceUnderCaret(element)
        if (!place) return
        // It trails a little, so a new line is a move and not a jump.
        const share = prefersStillness() ? 1 : 0.4
        const x = agentPointer.x.get()
        const y = agentPointer.y.get()
        placeAgentPointer({ x: x + (place.x - x) * share, y: y + (place.y - y) * share })
      }
      let { holds } = gate
      let caret = readCaret(element)
      for (let index = 0; index < letters.length;) {
        await gate.pass()
        if (!element.isConnected) throw new Error('What it was writing in is no longer open')
        if (gate.holds !== holds || document.activeElement !== element) {
          // The person may have been elsewhere meanwhile, in this text too.
          ;({ holds } = gate)
          element.focus({ preventScroll: true })
          if (document.activeElement !== element) throw new Error('It cannot write here now')
          caret.restore()
          // The editor hears of it in the next frame, and the person may act in that one.
          await nextFrame()
          continue
        }
        if (letters[index] === '\n' && !isField) {
          element.dispatchEvent(
            new KeyboardEvent('keydown', {
              bubbles: true,
              cancelable: true,
              code: 'Enter',
              key: 'Enter',
              keyCode: 13,
            })
          )
          index += 1
        } else {
          const rest = letters.slice(index, index + size)
          const end = isField ? -1 : rest.indexOf('\n')
          const part = (end < 0 ? rest : rest.slice(0, end)).join('')
          if (!document.execCommand('insertText', false, part)) {
            throw new Error('The text could not be written')
          }
          index += [...part].length
        }
        caret = readCaret(element)
        followCaret()
        await gate.wait(prefersStillness() ? 0 : KEY_MS)
      }
    },
  }
}
