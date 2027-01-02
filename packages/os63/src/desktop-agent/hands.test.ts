import { expect, it, vi } from 'vitest'
import { AgentGate } from './gate'
import { createHands } from './hands'
import { agentPointer, placeAgentPointer } from './pointer'

const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve))

it('lets go of a window the moment the person comes in, and says so', async () => {
  const gate = new AgentGate()
  const handle = document.body.appendChild(document.createElement('div'))
  const onDown = vi.fn()
  const onUp = vi.fn()
  handle.addEventListener('mousedown', onDown)
  document.addEventListener('mouseup', onUp)

  const dragged = createHands(gate).drag(handle, { x: 0, y: 0 }, () => ({ x: 900, y: 0 }))
  await vi.waitFor(() => expect(onDown).toHaveBeenCalledOnce())
  await nextFrame()
  gate.hold()
  expect(onUp).toHaveBeenCalledOnce()

  const onMove = vi.fn()
  document.addEventListener('mousemove', onMove)
  gate.release()
  await expect(dragged).resolves.toBe(false)
  expect(onMove).not.toHaveBeenCalled()
  expect(onUp).toHaveBeenCalledOnce()
})

it('does not press what the person moved on from, and presses again when they only paused it', async () => {
  const gate = new AgentGate()
  const button = document.body.appendChild(document.createElement('button'))
  const onClick = vi.fn()
  const onDown = vi.fn()
  button.addEventListener('click', onClick)
  button.addEventListener('mousedown', onDown)
  const hands = createHands(gate)

  const clicked = hands.click(button)
  await vi.waitFor(() => expect(onDown).toHaveBeenCalledOnce())
  gate.hold()
  gate.release()
  await clicked
  expect(onDown).toHaveBeenCalledTimes(2)
  expect(onClick).toHaveBeenCalledOnce()

  const refused = hands.click(button, () => {
    throw new Error('Something else is selected now')
  })
  await expect(refused).rejects.toThrow('Something else')
  expect(onClick).toHaveBeenCalledOnce()
})

it('says so when what it writes in is gone, instead of writing elsewhere', async () => {
  const field = document.createElement('textarea')
  await expect(createHands(new AgentGate()).type('words', field)).rejects.toThrow('no longer open')
})

it('keeps its pointer under the end of what it writes, off the words', async () => {
  const page = document.body.appendChild(document.createElement('div'))
  page.tabIndex = 0
  const text = page.appendChild(document.createTextNode(''))
  const getCaret = () => new DOMRect(40 + text.data.length * 8, 100, 0, 20)
  Range.prototype.getBoundingClientRect = getCaret
  document.execCommand = (_, __, part = '') => {
    text.appendData(part)
    document.getSelection()?.collapse(text, text.length)
    return true
  }
  placeAgentPointer({ x: 50, y: 110 })
  page.focus()

  await createHands(new AgentGate()).type('a line long enough', page)
  expect(text.data).toBe('a line long enough')
  expect(agentPointer.y.get()).toBeGreaterThan(getCaret().bottom)
  expect(agentPointer.x.get()).toBeGreaterThan(getCaret().right - 24)
})

it('still replaces the chosen words when the person came in before the first letter', async () => {
  const page = document.body.appendChild(document.createElement('div'))
  page.tabIndex = 0
  const text = page.appendChild(document.createTextNode('Milk and bread'))
  document.execCommand = (_, __, part = '') => {
    const range = document.getSelection()?.getRangeAt(0)
    if (!range) return false
    const { startOffset } = range
    text.replaceData(startOffset, range.endOffset - startOffset, part)
    document.getSelection()?.collapse(text, startOffset + part.length)
    return true
  }
  page.focus()
  document.getSelection()?.setBaseAndExtent(text, 0, text, 4)
  const gate = new AgentGate()
  const typed = createHands(gate).type('Tea', page)
  gate.hold()
  document.getSelection()?.collapse(text, 9)
  gate.release()
  await typed
  expect(text.data).toBe('Tea and bread')
})
