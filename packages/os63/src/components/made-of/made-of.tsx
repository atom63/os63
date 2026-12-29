import { AnimatePresence } from 'motion/react'
import { lazy, Suspense, useEffect } from 'react'
import { useWindowManager } from '../../windowing'
import { resolveWindowPreview } from '../../windowing/core/window-preview'
import { useMadeOf } from './made-of-store'

// With a list of every component, which only this view needs.
const MadeOfView = lazy(() =>
  import('./made-of-view').then(({ MadeOfView: component }) => ({ default: component }))
)

/** "What is this window made of": the design system components in the window in front. */
export function MadeOf() {
  const windowId = useMadeOf(state => state.windowId)
  const close = useMadeOf(state => state.close)
  const window = useWindowManager(state => state.windows.get(windowId ?? ''))
  const app = useWindowManager(state => state.apps.get(window?.appId ?? ''))
  const isInFront = useWindowManager(
    state =>
      state.focusedWindowId === windowId && !state.isOverviewOpen && window?.state !== 'minimized'
  )
  const isOpen = windowId !== null && window !== undefined && isInFront

  // It is about the window in front, so it goes when another one comes there.
  useEffect(() => {
    if (windowId !== null && !isOpen) close()
  }, [close, isOpen, windowId])

  const frame = isOpen
    ? document.querySelector<HTMLElement>(`[data-window-frame][data-window-id="${windowId}"]`)
    : null

  return (
    <Suspense fallback={null}>
      <AnimatePresence>
        {frame && window && (
          <MadeOfView
            frame={frame}
            key={windowId}
            onClose={close}
            title={resolveWindowPreview(app, window).title}
          />
        )}
      </AnimatePresence>
    </Suspense>
  )
}
