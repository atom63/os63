import { useEffect, useLayoutEffect, useRef } from 'react'
import { useWindowScrollStore } from '../stores/window-scroll-store'

/**
 * Window Scroll Persistence Hook
 *
 * Manages scroll position persistence for window content areas.
 * Works with nested scroll containers in apps with fixed toolbars/sidebars.
 *
 * @param windowId - Unique window instance ID
 * @param isFocused - Whether the window is currently focused
 * @returns Ref to attach to the scrollable container element
 *
 * @example
 * ```tsx
 * function MyApp({ windowId }: AppProps) {
 *   const isFocused = useWindowManager(state => state.focusedWindowId === windowId)
 *   const scrollRef = useWindowScroll(windowId, isFocused)
 *
 *   return (
 *     <WindowScrollArea viewportRef={scrollRef}>
 *       <Content />
 *     </WindowScrollArea>
 *   )
 * }
 * ```
 */
export function useWindowScroll<T extends HTMLElement>(windowId: string, isFocused: boolean) {
  const scrollRef = useRef<T>(null)
  const hasRestoredScrollRef = useRef(false)
  // Use individual selectors to avoid re-renders on every scroll state change.
  // Destructuring the whole store subscribes to all state updates (new scrollPositions
  // reference on every scroll event → unnecessary re-render of every window).
  const saveScrollPosition = useWindowScrollStore(state => state.saveScrollPosition)
  const getScrollPosition = useWindowScrollStore(state => state.getScrollPosition)

  // Use layout effect to restore scroll position synchronously before paint
  // This runs before the browser paints, preventing any visual flash
  useLayoutEffect(() => {
    const container = scrollRef.current
    if (!container) return

    // Only restore when focused and haven't restored yet this cycle
    if (isFocused && !hasRestoredScrollRef.current) {
      const savedPosition = getScrollPosition(windowId)

      if (savedPosition) {
        // Restore synchronously before browser paint to prevent flash
        container.scrollTop = savedPosition.scrollTop
        container.scrollLeft = savedPosition.scrollLeft
        hasRestoredScrollRef.current = true
      } else {
        // No saved position, mark as restored to prevent unnecessary checks
        hasRestoredScrollRef.current = true
      }
    }
  }, [isFocused, windowId, getScrollPosition])

  // Save scroll position on scroll events
  useEffect(() => {
    const container = scrollRef.current
    if (!container) return

    const handleScroll = () => {
      saveScrollPosition(windowId, container.scrollTop, container.scrollLeft)
    }

    // Use passive listener for better scroll performance
    container.addEventListener('scroll', handleScroll, { passive: true })

    return () => {
      container.removeEventListener('scroll', handleScroll)
    }
  }, [windowId, saveScrollPosition])

  // Save scroll position when window loses focus
  useEffect(() => {
    const container = scrollRef.current
    if (!container || isFocused) return

    // Save current scroll position when losing focus
    saveScrollPosition(windowId, container.scrollTop, container.scrollLeft)
  }, [isFocused, windowId, saveScrollPosition])

  // Reset restoration flag when window loses focus
  useEffect(() => {
    if (!isFocused) {
      hasRestoredScrollRef.current = false
    }
  }, [isFocused])

  return scrollRef
}
