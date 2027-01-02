import { expect, it, vi } from 'vitest'
import { AgentGate } from './gate'
import { createHands } from './hands'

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
