import { expect, it, vi } from 'vitest'
import { AgentLedger } from './ledger'
import type { AgentLedgerSource } from './types'

function createSource(initial: Record<string, unknown>) {
  const values = new Map(Object.entries(initial))
  const source: AgentLedgerSource = {
    read: () => new Map(values),
    write: changes => {
      for (const [key, value] of changes) {
        if (value === undefined) values.delete(key)
        else values.set(key, value)
      }
    },
  }
  return { source, values }
}

it('puts back what the agent changed and keeps what the person did', async () => {
  const { source, values } = createSource({ mode: 'dark', wallpaper: 'dunes' })
  const ledger = new AgentLedger([source])

  values.set('mode', 'light').set('note', 'by the agent')
  ledger.record()
  values.set('wallpaper', 'by the person')
  ledger.skip()
  values.set('mode', 'dim')
  ledger.record()

  await ledger.putBack()
  expect(Object.fromEntries(values)).toEqual({ mode: 'dark', wallpaper: 'by the person' })
})

it('leaves alone what the person changed after the agent, even after it ended', async () => {
  const { source, values } = createSource({ accent: 'blue', mode: 'dark' })
  const ledger = new AgentLedger([source])
  values.set('mode', 'light').set('accent', 'orange')
  ledger.record()
  values.set('mode', 'system')

  await ledger.putBack()
  expect(Object.fromEntries(values)).toEqual({ accent: 'blue', mode: 'system' })
})

it('puts a window back although going back to the other system moves it first', async () => {
  const windows = createSource({})
  const system = createSource({ system: 'macos' })
  const ledger = new AgentLedger([
    {
      ...system.source,
      write: changes => {
        system.source.write(changes)
        windows.values.set('settings', 'moved by the system')
      },
    },
    windows.source,
  ])
  system.values.set('system', 'windows')
  windows.values.set('settings', 'opened')
  ledger.record()

  await ledger.putBack()
  expect(windows.values.size).toBe(0)
})

it('has nothing to put back when a value ends where it began', async () => {
  const { source, values } = createSource({ mode: 'dark' })
  const write = vi.spyOn(source, 'write')
  const ledger = new AgentLedger([source])
  values.set('mode', 'light')
  ledger.record()
  values.set('mode', 'dark')
  ledger.record()

  expect(ledger.hasChanges).toBe(false)
  await ledger.putBack()
  expect(write).not.toHaveBeenCalled()
})

it('keeps what the agent added once the person uses what is in it', async () => {
  for (const isUsed of [false, true]) {
    const items = createSource({})
    const contents = createSource({})
    const ledger = new AgentLedger([
      { ...contents.source, write: () => {} },
      { ...items.source, getLinks: () => ['list'] },
    ])
    items.values.set('widget', 'made by the agent')
    contents.values.set('list', 'nothing ticked')
    ledger.record()
    if (isUsed) contents.values.set('list', 'ticked by the person')

    await ledger.putBack()
    expect(items.values.has('widget')).toBe(isUsed)
  }
})
