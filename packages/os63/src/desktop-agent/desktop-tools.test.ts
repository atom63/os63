import { afterEach, expect, it, vi } from 'vitest'
import { createDesktopTools } from './desktop-tools'
import { AgentGate } from './gate'
import { createHands } from './hands'

/** A menu bar whose File menu has one item, which throws something away. */
function showMenu() {
  const onTrash = vi.fn()
  const bar = document.body.appendChild(document.createElement('div'))
  bar.setAttribute('role', 'menubar')
  bar.innerHTML = '<div role="menuitem">File</div>'
  const close = () => document.querySelector('[role="menu"]')?.remove()
  bar.firstElementChild?.addEventListener('click', () => {
    const menu = document.body.appendChild(document.createElement('div'))
    menu.setAttribute('role', 'menu')
    menu.innerHTML = '<div role="menuitem">Move to Trash</div>'
    menu.addEventListener('click', onTrash)
  })
  return { close, onTrash }
}

function createPress(approve: () => Promise<boolean>) {
  const gate = new AgentGate()
  const tools = createDesktopTools({ approve, gate, hands: createHands(gate) })
  const press = tools.find(({ name }) => name === 'press')
  return async (control: string) => press?.run({ control })
}

afterEach(() => {
  document.body.innerHTML = ''
})

it('does what the person allowed, although their answer closed the menu it is in', async () => {
  const { close, onTrash } = showMenu()
  const press = createPress(() => {
    close()
    return Promise.resolve(true)
  })
  await press('File')
  await press('Move to Trash')
  expect(onTrash).toHaveBeenCalledOnce()
})

it('asks the person once, and takes their no', async () => {
  const { onTrash } = showMenu()
  const approve = vi.fn().mockResolvedValue(false)
  const press = createPress(approve)
  await press('File')
  await expect(press('Move to Trash')).rejects.toThrow('The person said no')
  await expect(press('Move to Trash')).rejects.toThrow('The person said no')
  expect(approve).toHaveBeenCalledOnce()
  expect(onTrash).not.toHaveBeenCalled()
})
