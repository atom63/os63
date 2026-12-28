import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
} from 'react'
import { createPortal } from 'react-dom'

/** What an app put in its window's title bar and beside its body. */
interface WindowChromeShape {
  hasLeading: boolean
  /** False for the app's first shape: a column that opens with its window does not slide in. */
  isChange?: boolean
  hasSidebar: boolean
  hasTools: boolean
  title: ReactNode
}

type Slot = HTMLElement | null

interface WindowChromeSlots {
  leading: Slot
  setShape: (shape: WindowChromeShape | null) => void
  sidebar: Slot
  tools: Slot
}

const WindowChromeContext = createContext<WindowChromeSlots | null>(null)

export const WindowChromeProvider = WindowChromeContext.Provider

/** The frame's half: which parts to draw, and where the app's own land. */
export function useWindowChromeSlots() {
  const [shape, storeShape] = useState<WindowChromeShape | null>(null)
  const setShape = useCallback<WindowChromeSlots['setShape']>(next => {
    storeShape(previous => next && { ...next, isChange: previous !== null })
  }, [])
  const [leading, setLeading] = useState<Slot>(null)
  const [tools, setTools] = useState<Slot>(null)
  const [sidebar, setSidebar] = useState<Slot>(null)
  const slots = useMemo(
    () => ({ leading, setShape, sidebar, tools }),
    [leading, setShape, sidebar, tools]
  )
  return { setLeading, setSidebar, setTools, shape, slots }
}

interface WindowChromeProps {
  /** Whether the places show. Keep `sidebar` as it is while they are closed, so they slide away whole. */
  isSidebarOpen?: boolean
  /** Tools before the title, such as back and forward. */
  leading?: ReactNode
  /** The places of the app. They run the height of the window on macOS and sit under the bar on Windows. */
  sidebar?: ReactNode
  /** What the window shows now, such as the open folder. The app's name stands in for it. */
  title?: string
  /** Tools at the end of the bar. */
  tools?: ReactNode
}

/**
 * Puts an app's tools in its window's title bar and its places beside the body. Render it anywhere in
 * the app: the parts keep the app's state and context, and go when it unmounts.
 */
export function WindowChrome({
  isSidebarOpen = true,
  leading,
  sidebar,
  title,
  tools,
}: WindowChromeProps) {
  const slots = useContext(WindowChromeContext)
  const setShape = slots?.setShape
  const hasLeading = Boolean(leading)
  const hasSidebar = Boolean(sidebar) && isSidebarOpen
  const hasTools = Boolean(tools)

  // Before the first paint, so the window never shows its plain bar first.
  useLayoutEffect(() => {
    setShape?.({ hasLeading, hasSidebar, hasTools, title })
  }, [hasLeading, hasSidebar, hasTools, setShape, title])
  const clear = useCallback(() => setShape?.(null), [setShape])
  useLayoutEffect(() => clear, [clear])

  if (!slots) return null
  return (
    <>
      {slots.leading && createPortal(leading, slots.leading)}
      {slots.tools && createPortal(tools, slots.tools)}
      {slots.sidebar && createPortal(sidebar, slots.sidebar)}
    </>
  )
}
