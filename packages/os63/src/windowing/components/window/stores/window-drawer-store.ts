import { create } from 'zustand'
import { loadWindowSession, updateWindowSessionDrawers } from './window-session-persistence'

export type WindowDrawerScope = 'desktop' | `window:${string}`

interface WindowDrawerStore {
  closeDrawer: (scope: WindowDrawerScope) => void
  drawers: Map<WindowDrawerScope, string>
  openDrawer: (scope: WindowDrawerScope, drawerId: string) => void
}

function getInitialDrawers(): Map<WindowDrawerScope, string> {
  const session = loadWindowSession()
  const drawers = new Map<WindowDrawerScope, string>()

  for (const drawer of session?.desktop.drawerScopes ?? []) {
    if (drawer.scope === 'desktop') {
      drawers.set(drawer.scope, drawer.drawerId)
    }
  }

  return drawers
}

function persistDrawers(drawers: Map<WindowDrawerScope, string>): void {
  updateWindowSessionDrawers(
    Array.from(drawers.entries())
      .filter(([scope]) => scope === 'desktop')
      .map(([scope, drawerId]) => ({ scope, drawerId }))
  )
}

export const useWindowDrawerStore = create<WindowDrawerStore>(set => ({
  drawers: getInitialDrawers(),

  openDrawer: (scope, drawerId) => {
    set(state => {
      const drawers = new Map(state.drawers)
      drawers.set(scope, drawerId)
      persistDrawers(drawers)
      return { drawers }
    })
  },

  closeDrawer: scope => {
    set(state => {
      const drawers = new Map(state.drawers)
      drawers.delete(scope)
      persistDrawers(drawers)
      return { drawers }
    })
  },
}))

export function getWindowDrawerScope(windowId: string): WindowDrawerScope {
  return `window:${windowId}`
}
