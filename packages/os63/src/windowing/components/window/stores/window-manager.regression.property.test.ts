import fc from 'fast-check'
import { expect, it } from 'vitest'
import type { AppDefinition } from '../../../core/types'
import { useWindowManager } from './window-manager'

function resetWindowManager() {
  useWindowManager.setState({
    apps: new Map(),
    focusedWindowId: null,
    hasRestoredWindowSession: true,
    isOverviewOpen: false,
    nextZIndex: 100,
    recentApps: [],
    recentAppSnapshots: [],
    recentDocuments: [],
    windows: new Map(),
  })
}

const fixedSizeApp: AppDefinition = {
  component: () => null,
  description: 'calculator app',
  id: 'calculator',
  icon: 'appWindow',
  isMaximizable: false,
  isResizable: false,
  name: 'calculator',
}

const snapDirection = fc.constantFrom(
  'left',
  'right',
  'top',
  'bottom',
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right'
) as fc.Arbitrary<Parameters<ReturnType<typeof useWindowManager.getState>['snapWindow']>[1]>

// Every path the UI can take to resize or tile a window.
const action = fc.oneof(
  fc.constant({ kind: 'toggleMaximize' as const }),
  fc.constant({ kind: 'maximize' as const }),
  fc.constant({ kind: 'minimize' as const }),
  fc.constant({ kind: 'restore' as const }),
  snapDirection.map(direction => ({ kind: 'snap' as const, direction })),
  fc
    .record({ width: fc.integer({ min: 0, max: 3000 }), height: fc.integer({ min: 0, max: 3000 }) })
    .map(size => ({ kind: 'resize' as const, size }))
)

// PR 184 (written without the hash: check:token-usage reads it as a hex colour):
// Calculator left isMaximizable unset, and the other paths (drag to an
// edge, snap, a programmatic maximize) could still maximize or tile a
// fixed-size utility window. Under any sequence of window actions it must
// never be maximized or snapped, and its size must never change.
it('PR 184 a fixed-size window is never maximized, snapped or resized', () => {
  fc.assert(
    fc.property(fc.array(action, { maxLength: 25 }), actions => {
      resetWindowManager()
      const manager = useWindowManager.getState()
      manager.registerApp(fixedSizeApp)
      const id = manager.launchApp('calculator')?.id ?? ''
      const initialSize = { ...useWindowManager.getState().windows.get(id)?.size }

      for (const step of actions) {
        const state = useWindowManager.getState()
        if (step.kind === 'toggleMaximize') state.toggleMaximize(id)
        else if (step.kind === 'maximize') state.maximizeWindow(id)
        else if (step.kind === 'minimize') state.minimizeWindow(id)
        else if (step.kind === 'restore') state.restoreWindow(id)
        else if (step.kind === 'snap') state.snapWindow(id, step.direction)
        else state.resizeWindow(id, step.size)

        const win = useWindowManager.getState().windows.get(id)
        expect(win).toBeDefined()
        expect(['normal', 'minimized']).toContain(win?.state)
        expect(win?.size).toEqual(initialSize)
      }
    }),
    { numRuns: 150 }
  )
})
