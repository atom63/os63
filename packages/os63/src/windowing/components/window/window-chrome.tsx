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
  hasBars: boolean
  /** False where the app's own rows, or nothing, stand in for the menus under the title. */
  hasMenus: boolean
  hasLeading: boolean
  /** False for the app's first shape: a column that opens with its window does not slide in. */
  isChange?: boolean
  hasSidebar: boolean
  hasSidebarTool: boolean
  hasTools: boolean
  title: ReactNode
}

type Slot = HTMLElement | null

interface WindowChromeSlots {
  bars: Slot
  leading: Slot
  setShape: (shape: WindowChromeShape | null) => void
  sidebar: Slot
  sidebarTool: Slot
  /** The window itself, for a dialog that belongs to it. Null on a phone, where the window is the screen. */
  surface: Slot
  tools: Slot
  windowId: string
}

const WindowChromeContext = createContext<WindowChromeSlots | null>(null)

export const WindowChromeProvider = WindowChromeContext.Provider

/** The frame's half: which parts to draw, and where the app's own land. */
export function useWindowChromeSlots(windowId: string, isPhone: boolean) {
  const [shape, storeShape] = useState<WindowChromeShape | null>(null)
  const setShape = useCallback<WindowChromeSlots['setShape']>(next => {
    storeShape(previous => next && { ...next, isChange: previous !== null })
  }, [])
  const [bars, setBars] = useState<Slot>(null)
  const [leading, setLeading] = useState<Slot>(null)
  const [tools, setTools] = useState<Slot>(null)
  const [sidebar, setSidebar] = useState<Slot>(null)
  const [sidebarTool, setSidebarTool] = useState<Slot>(null)
  const [windowElement, setSurface] = useState<Slot>(null)
  const surface = isPhone ? null : windowElement
  const slots = useMemo(
    () => ({ bars, leading, setShape, sidebar, sidebarTool, surface, tools, windowId }),
    [bars, leading, setShape, sidebar, sidebarTool, surface, tools, windowId]
  )
  return { setBars, setLeading, setSidebar, setSidebarTool, setSurface, setTools, shape, slots }
}

/** The window this is rendered in: its element, and its id. Both are null outside a window. */
export function useWindowSurface() {
  const slots = useContext(WindowChromeContext)
  return { surface: slots?.surface ?? null, windowId: slots?.windowId ?? null }
}

interface WindowChromeProps {
  /**
   * Rows of tools under the title bar, across the window. They stand in for the menus a window has there
   * on Windows; the commands keep their shortcuts. `null` leaves that place empty.
   */
  bars?: ReactNode
  /** Whether the places show. Keep `sidebar` as it is while they are closed, so they slide away whole. */
  isSidebarOpen?: boolean
  /** Keeps the title for assistive technology only, as a small Mac window does. */
  isTitleHidden?: boolean
  /** Tools before the title, such as back and forward. */
  leading?: ReactNode
  /** The places of the app. They run the height of the window on macOS and sit under the bar on Windows. */
  sidebar?: ReactNode
  /** The button that opens and closes the places. It sits over their end on macOS, and first in the bar while they are closed. */
  sidebarTool?: ReactNode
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
  bars,
  isSidebarOpen = true,
  isTitleHidden = false,
  leading,
  sidebar,
  sidebarTool,
  title,
  tools,
}: WindowChromeProps) {
  const slots = useContext(WindowChromeContext)
  const setShape = slots?.setShape
  const hasBars = Boolean(bars)
  const hasMenus = bars === undefined
  const hasLeading = Boolean(leading)
  const hasSidebar = Boolean(sidebar) && isSidebarOpen
  const hasSidebarTool = Boolean(sidebarTool)
  const hasTools = Boolean(tools)

  // Before the first paint, so the window never shows its plain bar first.
  useLayoutEffect(() => {
    const shownTitle = isTitleHidden ? <span className="sr-only">{title}</span> : title
    setShape?.({
      hasBars,
      hasLeading,
      hasMenus,
      hasSidebar,
      hasSidebarTool,
      hasTools,
      title: shownTitle,
    })
  }, [
    hasBars,
    hasLeading,
    hasMenus,
    hasSidebar,
    hasSidebarTool,
    hasTools,
    isTitleHidden,
    setShape,
    title,
  ])
  const clear = useCallback(() => setShape?.(null), [setShape])
  useLayoutEffect(() => clear, [clear])

  if (!slots) return null
  return (
    <>
      {slots.sidebarTool && createPortal(sidebarTool, slots.sidebarTool)}
      {slots.bars && createPortal(bars, slots.bars)}
      {slots.leading && createPortal(leading, slots.leading)}
      {slots.tools && createPortal(tools, slots.tools)}
      {slots.sidebar && createPortal(sidebar, slots.sidebar)}
    </>
  )
}
