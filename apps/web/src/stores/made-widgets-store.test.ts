import { beforeEach, expect, it, vi } from 'vitest'

const SPEC = { blocks: [{ kind: 'figure', label: 'Nights', value: '2' }], title: 'Kyoto' }

beforeEach(() => {
  vi.resetModules()
  localStorage.clear()
})

it('brings made widgets back after a reload, without those that left the desktop or cannot be read', async () => {
  const before = await import('@atom63/os63')
  const made = await import('./made-widgets-store')
  made.registerSpec('made-1', 'Kyoto')
  made.registerSpec('made-2', 'Broken')
  before.useDesktopItemsStore.getState().addWidgetInstance('made-1')
  before.useDesktopItemsStore.getState().addWidgetInstance('made-2')
  localStorage.setItem(
    'os63-made-widgets',
    JSON.stringify({
      state: { specs: { 'made-1': SPEC, 'made-2': { title: 'Broken' }, 'made-3': SPEC } },
      version: 1,
    })
  )

  vi.resetModules()
  const { useMadeWidgetsStore } = await import('./made-widgets-store')
  const { useDesktopItemsStore } = await import('@atom63/os63')
  expect(useMadeWidgetsStore.getState().specs).toEqual({ 'made-1': SPEC })
  useDesktopItemsStore.getState().removeUnregisteredWidgets()
  expect(useDesktopItemsStore.getState().getAllItems()).toMatchObject([{ widgetId: 'made-1' }])
})
