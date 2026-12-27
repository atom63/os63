import { create } from 'zustand'

/**
 * Window Scroll Position Store
 * Persists scroll positions for each window's content area
 * so users don't lose their place when switching between windows
 */

interface ScrollPosition {
  scrollLeft: number
  scrollTop: number
  timestamp: number
}

interface WindowScrollState {
  // Record of windowId -> scroll position (plain object is cheaper to copy than Map)
  scrollPositions: Record<string, ScrollPosition>
}

interface WindowScrollActions {
  // Clear all scroll positions
  clearAllScrollPositions: () => void

  // Clear scroll position for a window (when window closes)
  clearScrollPosition: (windowId: string) => void

  // Get scroll position for a window
  getScrollPosition: (windowId: string) => ScrollPosition | undefined
  // Save scroll position for a window
  saveScrollPosition: (windowId: string, scrollTop: number, scrollLeft: number) => void
}

type WindowScrollStore = WindowScrollState & WindowScrollActions

export const useWindowScrollStore = create<WindowScrollStore>((set, get) => ({
  scrollPositions: {},

  saveScrollPosition: (windowId: string, scrollTop: number, scrollLeft: number) => {
    set(state => ({
      scrollPositions: {
        ...state.scrollPositions,
        [windowId]: { scrollTop, scrollLeft, timestamp: Date.now() },
      },
    }))
  },

  getScrollPosition: (windowId: string) => {
    return get().scrollPositions[windowId]
  },

  clearScrollPosition: (windowId: string) => {
    set(state => {
      const { [windowId]: _, ...rest } = state.scrollPositions
      return { scrollPositions: rest }
    })
  },

  clearAllScrollPositions: () => {
    set({ scrollPositions: {} })
  },
}))
