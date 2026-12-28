/**
 * Window UI State Store
 * Persists UI state (like sidebar visibility) per window
 */

import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface WindowUIState {
  // Map of windowId to sidebar visibility state
  sidebarStates: Record<string, boolean>

  // Map of windowId to sidebar width
  sidebarWidths: Record<string, number>

  // Map of windowId to a freeform per-window string selection (e.g. the Resume
  // app's active document variant, 'resume' | 'cv'). Generic so apps can persist
  // a small last-viewed choice without a bespoke store.
  windowVariants: Record<string, string>
}

interface WindowUIActions {
  getSidebarWidth: (windowId: string) => number
  setSidebarState: (windowId: string, visible: boolean) => void
  setSidebarWidth: (windowId: string, width: number) => void

  getWindowVariant: (windowId: string) => string | undefined
  setWindowVariant: (windowId: string, variant: string) => void
}

export const DEFAULT_SIDEBAR_WIDTH = 208 // 13rem = 208px

export const useWindowUIStore = create<WindowUIState & WindowUIActions>()(
  persist(
    (set, get) => ({
      sidebarStates: {},
      sidebarWidths: {},
      windowVariants: {},

      setSidebarState: (windowId: string, visible: boolean) => {
        set(state => ({
          sidebarStates: {
            ...state.sidebarStates,
            [windowId]: visible,
          },
        }))
      },

      getSidebarWidth: (windowId: string) => {
        return get().sidebarWidths[windowId] ?? DEFAULT_SIDEBAR_WIDTH
      },

      setSidebarWidth: (windowId: string, width: number) => {
        set(state => ({
          sidebarWidths: {
            ...state.sidebarWidths,
            [windowId]: width,
          },
        }))
      },

      getWindowVariant: (windowId: string) => {
        return get().windowVariants[windowId]
      },

      setWindowVariant: (windowId: string, variant: string) => {
        set(state => ({
          windowVariants: {
            ...state.windowVariants,
            [windowId]: variant,
          },
        }))
      },
    }),
    {
      name: 'atom63-window-ui-state',
      partialize: state => ({
        sidebarStates: state.sidebarStates,
        sidebarWidths: state.sidebarWidths,
        windowVariants: state.windowVariants,
      }),
    }
  )
)
