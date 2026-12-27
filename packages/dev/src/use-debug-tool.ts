import { useSyncExternalStore } from 'react'

/** The debug tools this package draws. The app owns the Elements outlines, which are CSS. */
export const DEBUG_TOOLS = ['layout', 'structure', 'spacing', 'info'] as const

export type DebugTool = (typeof DEBUG_TOOLS)[number]

const listeners = new Set<() => void>()
/** The tools that are on when storage is blocked: they then last until the next reload. */
const fallback = new Set<DebugTool>()

const storageKey = (tool: DebugTool) => `a63-dev:${tool}`

function isOn(tool: DebugTool): boolean {
  try {
    return window.sessionStorage.getItem(storageKey(tool)) === 'on'
  } catch {
    return fallback.has(tool)
  }
}

export function setDebugTool(tool: DebugTool, on: boolean) {
  if (on) {
    fallback.add(tool)
  } else {
    fallback.delete(tool)
  }
  try {
    if (on) {
      window.sessionStorage.setItem(storageKey(tool), 'on')
    } else {
      window.sessionStorage.removeItem(storageKey(tool))
    }
  } catch {
    // See `fallback`.
  }
  for (const listener of listeners) {
    listener()
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Whether a debug tool is on: off by default and remembered for this browser tab. Every caller
 * shares it, so a settings page and a shortcut stay in step.
 */
export function useDebugTool(tool: DebugTool): boolean {
  return useSyncExternalStore(
    subscribe,
    () => isOn(tool),
    () => false
  )
}
