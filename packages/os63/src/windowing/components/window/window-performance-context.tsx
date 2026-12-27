import { createContext, useContext } from 'react'

interface WindowPerformanceContextType {
  /**
   * True when the window is not focused.
   * Apps can use this to reduce non-visible background work.
   */
  isBackground: boolean

  /**
   * True when the window is being dragged
   * Animations should pause during drag for better performance
   */
  isDragging: boolean

  /**
   * True when the window is focused
   * Background windows might want to reduce animation intensity
   */
  isFocused: boolean

  /**
   * True when the window is minimized but its mount policy keeps content alive.
   */
  isMinimized: boolean

  /**
   * True when the window is being resized
   * Animations should pause during resize for better performance
   */
  isResizing: boolean

  /**
   * Convenience flag - true if any performance-impacting action is happening
   * Use this to pause expensive operations
   */
  shouldPauseAnimations: boolean

  /**
   * True when apps should avoid expensive work that is not user-visible.
   */
  shouldReduceWork: boolean
}

const WindowPerformanceContext = createContext<WindowPerformanceContextType>({
  isBackground: false,
  isDragging: false,
  isResizing: false,
  isFocused: true,
  isMinimized: false,
  shouldPauseAnimations: false,
  shouldReduceWork: false,
})

export function useWindowPerformance() {
  return useContext(WindowPerformanceContext)
}

export { WindowPerformanceContext }
