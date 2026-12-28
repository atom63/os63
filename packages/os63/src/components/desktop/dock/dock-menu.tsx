import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@atom63/ui-react'
import { type AppMenuItem, AppMenuItems } from '@atom63/ui-react/desktop'
import { type PointerEvent, type ReactElement, useEffect, useId, useRef, useState } from 'react'
import { create } from 'zustand'

/** One menu at a time, and no names over the icons while it is open. */
const useOpenDockMenu = create<{ id: string | null }>()(() => ({ id: null }))

export const useIsDockMenuOpen = () => useOpenDockMenu(state => state.id !== null)

/** How long a press has to last to open the menu, and how far it may wander. */
const LONG_PRESS_MS = 450
const LONG_PRESS_TOLERANCE = 10

/** A held press, by finger, pen or the main mouse button. The click that ends it does nothing else. */
function useLongPress(onLongPress: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const start = useRef({ x: 0, y: 0 })
  const hasFired = useRef(false)
  const cancel = () => clearTimeout(timer.current)
  useEffect(() => () => clearTimeout(timer.current), [])

  // The click of the release comes right after it, or not at all. The menu hears of it too.
  const release = () => {
    cancel()
    setTimeout(() => {
      hasFired.current = false
    }, 60)
  }

  const props = {
    onClickCapture: (event: React.MouseEvent) => {
      if (!hasFired.current) return
      event.preventDefault()
      event.stopPropagation()
    },
    onPointerCancel: release,
    onPointerDown: (event: PointerEvent) => {
      hasFired.current = false
      cancel()
      if (event.button !== 0) return
      start.current = { x: event.clientX, y: event.clientY }
      timer.current = setTimeout(() => {
        hasFired.current = true
        onLongPress()
      }, LONG_PRESS_MS)
    },
    onPointerLeave: release,
    onPointerMove: (event: PointerEvent) => {
      const { x, y } = start.current
      if (Math.hypot(event.clientX - x, event.clientY - y) > LONG_PRESS_TOLERANCE) cancel()
    },
    onPointerUp: release,
  }
  return { hasFired, props }
}

/** Keeps the rows it opened with, so that they do not change while the menu fades out. */
function DockMenuRows({ getItems }: { getItems: () => readonly AppMenuItem[] }) {
  const [items] = useState(getItems)
  return <AppMenuItems items={items} />
}

interface DockMenuProps {
  /** The item's button. A plain press is its own. */
  children: ReactElement
  getItems: () => readonly AppMenuItem[]
}

/** The menu of a launcher item, over its icon: a right click, a held press or the arrow keys open it. */
export function DockMenu({ children, getItems }: DockMenuProps) {
  const id = useId()
  const isOpen = useOpenDockMenu(state => state.id === id)
  const open = () => useOpenDockMenu.setState({ id })
  const close = () => useOpenDockMenu.setState(state => (state.id === id ? { id: null } : state))
  const { hasFired, props: longPress } = useLongPress(open)
  // The item may go while its menu is open, such as an app that quits.
  useEffect(
    () => () => useOpenDockMenu.setState(state => (state.id === id ? { id: null } : state)),
    [id]
  )

  return (
    <DropdownMenu
      modal={false}
      onOpenChange={(isOpening, { reason }) => {
        // The click that ends the held press would close the menu it opened.
        if (hasFired.current) return
        if (!isOpening) close()
        else if (reason !== 'trigger-press') open()
      }}
      open={isOpen}
    >
      <DropdownMenuTrigger
        {...longPress}
        onContextMenu={event => {
          event.preventDefault()
          event.stopPropagation()
          open()
        }}
        render={children}
      />
      <DropdownMenuContent align="center" side="top" sideOffset={10}>
        <DockMenuRows getItems={getItems} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
