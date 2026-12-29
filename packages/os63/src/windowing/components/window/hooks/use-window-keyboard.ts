import { useEffect } from 'react'
import { isMobileViewport } from '../../../core/constants/layout'
import { useWindowManager } from '../stores/window-manager'

const SNAP_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'])

type WMState = ReturnType<typeof useWindowManager.getState>

export function isTextInput(el: Element | null): boolean {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return true
  if (el instanceof HTMLElement && el.isContentEditable) return true
  return false
}

function dispatchSnapAction(key: string, windowId: string, state: WMState) {
  const win = state.getWindow(windowId)
  if (!win) return

  switch (key) {
    case 'ArrowLeft': {
      state.snapWindow(windowId, 'left')
      break
    }
    case 'ArrowRight': {
      state.snapWindow(windowId, 'right')
      break
    }
    case 'ArrowUp': {
      state.toggleMaximize(windowId)
      break
    }
    case 'ArrowDown': {
      if (win.state === 'maximized' || win.state === 'snapped') {
        state.restoreWindow(windowId)
      } else {
        state.minimizeWindow(windowId)
      }
      break
    }
    default:
      break
  }
}

function cycleFocusedAppWindow(state: WMState, direction: 1 | -1): void {
  const { focusedWindowId } = state
  if (focusedWindowId === null) return

  const focusedWindow = state.windows.get(focusedWindowId)
  if (!focusedWindow) return

  const appWindows = Array.from(state.windows.values())
    .filter(window => window.appId === focusedWindow.appId)
    .sort((a, b) => b.zIndex - a.zIndex)

  if (appWindows.length < 2) return

  const currentIndex = appWindows.findIndex(window => window.id === focusedWindowId)
  const nextIndex = (Math.max(0, currentIndex) + direction + appWindows.length) % appWindows.length
  const nextWindow = appWindows[nextIndex]
  if (!nextWindow) return

  state.focusWindow(nextWindow.id)
}

function toggleSettingsWindow(state: WMState): void {
  const settingsWindow = Array.from(state.windows.values()).find(
    window => window.appId === 'settings'
  )
  if (
    settingsWindow &&
    settingsWindow.id === state.focusedWindowId &&
    settingsWindow.state !== 'minimized'
  ) {
    state.minimizeWindow(settingsWindow.id)
    return
  }

  state.launchApp('settings')
}

/**
 * Keyboard shortcuts for window snapping and management.
 * Cmd/Ctrl + Comma opens Settings.
 * Cmd/Ctrl + Arrow keys to snap, maximize, restore, or minimize the focused window.
 * Cmd/Ctrl + Backquote cycles windows within the focused app.
 * F3 toggles the window overview.
 */
export function useWindowKeyboard() {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // The app in front answers its own shortcuts first (⌘↑ is Enclosing Folder in Finder).
      if (e.defaultPrevented) return

      const state = useWindowManager.getState()

      if (e.key === 'F3') {
        e.preventDefault()
        state.toggleOverview()
        return
      }

      if (e.key === 'Escape' && state.isOverviewOpen) {
        e.preventDefault()
        state.closeOverview()
        return
      }

      if (!(e.metaKey || e.ctrlKey)) return

      if (e.key === ',') {
        e.preventDefault()
        toggleSettingsWindow(state)
        return
      }

      if (e.key === '`' || e.code === 'Backquote') {
        if (isTextInput(document.activeElement)) return
        e.preventDefault()
        cycleFocusedAppWindow(state, e.shiftKey ? -1 : 1)
        return
      }

      // On a phone every window fills the screen, and a new place would only show on a larger one.
      if (!SNAP_KEYS.has(e.key) || state.isOverviewOpen || isMobileViewport()) return
      if (isTextInput(document.activeElement)) return

      const { focusedWindowId } = state
      if (focusedWindowId === null) return

      e.preventDefault()
      dispatchSnapAction(e.key, focusedWindowId, state)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])
}
