import { AnimatePresence } from 'motion/react'
import { useEffect, useState } from 'react'
import { useWindowManager } from '../../windowing'
import { resolveWindowPreview } from '../../windowing/core/window-preview'
import { useMadeOf } from './made-of-store'

type View = typeof import('./made-of-view').MadeOfView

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

  // With a list of every component, which only this view needs. `lazy` would hold it back for 300ms the
  // first time, as React waits that long between a fallback and what it stands for.
  const [MadeOfView, setView] = useState<View | null>(null)
  const isNeeded = isOpen && MadeOfView === null
  useEffect(() => {
    if (!isNeeded) return
    import('./made-of-view').then(
      module => setView(() => module.MadeOfView),
      // Offline, or a new version is out. Another press tries again.
      close
    )
  }, [close, isNeeded])

  const frame = isOpen
    ? document.querySelector<HTMLElement>(`[data-window-frame][data-window-id="${windowId}"]`)
    : null

  return (
    <AnimatePresence>
      {MadeOfView && frame && window && (
        <MadeOfView
          frame={frame}
          key={windowId}
          onClose={close}
          title={resolveWindowPreview(app, window).title}
        />
      )}
    </AnimatePresence>
  )
}
