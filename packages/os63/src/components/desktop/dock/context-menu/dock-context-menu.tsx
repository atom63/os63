import { Popover, PopoverContent, PopoverTrigger } from '@atom63/ui-react'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '../../../../core/cn'
import type {
  AppPreviewMetadata,
  RecentDocumentEntry,
  Window,
} from '../../../../windowing/core/types'

// Shared dock menu state: when any dock menu opens, others close + tooltips suppressed.
const dismissListeners = new Set<() => void>()
let anyMenuOpen = false
const openChangeListeners = new Set<(open: boolean) => void>()

function notifyDismissOthers(except: () => void) {
  for (const listener of dismissListeners) {
    if (listener !== except) listener()
  }
}

function setAnyMenuOpen(open: boolean) {
  anyMenuOpen = open
  for (const listener of openChangeListeners) {
    listener(open)
  }
}

/** Subscribe to whether any dock menu is open (for tooltip suppression). */
export function useAnyDockMenuOpen() {
  const [isOpen, setIsOpen] = useState(anyMenuOpen)
  useEffect(() => {
    openChangeListeners.add(setIsOpen)
    return () => {
      openChangeListeners.delete(setIsOpen)
    }
  }, [])
  return isOpen
}

interface DockContextMenuProps {
  appName: string
  children: React.ReactNode | ((menuOpen: boolean) => React.ReactNode)
  getRecentDocuments?: () => RecentDocumentEntry[]
  getWindowPreview?: (window: Window) => AppPreviewMetadata
  getWindows?: () => Window[]
  isMinimized: boolean
  isPinned?: boolean
  isRunning: boolean
  launcherVariant?: 'dock' | 'taskbar'
  onFocusWindow?: (windowId: string) => void
  onMinimize?: () => void
  onOpen?: () => void
  onOptions?: () => void
  onOpenRecentDocument?: (document: RecentDocumentEntry) => void
  onQuit?: () => void
  onShowOverview?: () => void
  onTogglePinned?: () => void
}

/** Touch/pen long-press threshold (ms) before the dock menu opens. */
const LONG_PRESS_DURATION_MS = 450
/** Pointer travel (px) that cancels an in-flight long press. */
const LONG_PRESS_MOVE_TOLERANCE = 10

/**
 * Dock item popover menu — opens on right-click (desktop) or long-press (touch),
 * anchored above the dock icon. Uses Popover (side="top", align="center") instead
 * of ContextMenu so the menu always appears above the clicked icon rather than at
 * the cursor position.
 */
function DockContextMenuComponent({
  children,
  appName,
  isRunning,
  isMinimized,
  isPinned = false,
  launcherVariant = 'dock',
  getWindows,
  getWindowPreview,
  getRecentDocuments,
  onFocusWindow,
  onOpen,
  onMinimize,
  onQuit,
  onOptions,
  onOpenRecentDocument,
  onShowOverview,
  onTogglePinned,
}: DockContextMenuProps) {
  const [open, setOpenRaw] = useState(false)

  const setOpen = useCallback((v: boolean) => {
    setOpenRaw(v)
    setAnyMenuOpen(v)
  }, [])

  const dismiss = useCallback(() => setOpen(false), [setOpen])

  useEffect(() => {
    dismissListeners.add(dismiss)
    return () => {
      dismissListeners.delete(dismiss)
    }
  }, [dismiss])

  const openMenu = useCallback(() => {
    notifyDismissOthers(dismiss)
    setOpen(true)
  }, [dismiss, setOpen])

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()
      e.stopPropagation()
      openMenu()
    },
    [openMenu]
  )

  // Long-press opens the menu for touch, pen, and a held primary mouse button.
  // Tracked here so the click that follows the press can be swallowed before it
  // launches/focuses the app.
  const longPressTimerRef = useRef<ReturnType<typeof globalThis.setTimeout> | null>(null)
  const longPressFiredRef = useRef(false)
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null)

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      globalThis.clearTimeout(longPressTimerRef.current)
      longPressTimerRef.current = null
    }
    pointerStartRef.current = null
  }, [])

  useEffect(() => clearLongPress, [clearLongPress])

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      // Primary button / contact only — right-click is handled by onContextMenu.
      if (e.button !== 0) return
      longPressFiredRef.current = false
      clearLongPress()
      pointerStartRef.current = { x: e.clientX, y: e.clientY }
      longPressTimerRef.current = globalThis.setTimeout(() => {
        longPressFiredRef.current = true
        openMenu()
      }, LONG_PRESS_DURATION_MS)
    },
    [clearLongPress, openMenu]
  )

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    const start = pointerStartRef.current
    if (!start) return
    if (
      Math.abs(e.clientX - start.x) > LONG_PRESS_MOVE_TOLERANCE ||
      Math.abs(e.clientY - start.y) > LONG_PRESS_MOVE_TOLERANCE
    ) {
      if (longPressTimerRef.current !== null) {
        globalThis.clearTimeout(longPressTimerRef.current)
        longPressTimerRef.current = null
      }
      pointerStartRef.current = null
    }
  }, [])

  // Capture phase runs before the inner button's onClick, so a long-press that
  // already opened the menu won't also launch/focus the app.
  const handleClickCapture = useCallback((e: React.MouseEvent) => {
    if (longPressFiredRef.current) {
      longPressFiredRef.current = false
      e.preventDefault()
      e.stopPropagation()
    }
  }, [])

  const close = useCallback(() => setOpen(false), [setOpen])
  const windows = open ? (getWindows?.() ?? []) : []
  const recentDocuments = open ? (getRecentDocuments?.() ?? []) : []
  const hasWindowList = windows.length > 1
  const hasRecentDocuments = recentDocuments.length > 0
  const hasPrimaryAction =
    Boolean(isRunning && ((isMinimized && onOpen) || (!isMinimized && onMinimize))) ||
    Boolean(!isRunning && onOpen)
  const hasWindowActions = hasPrimaryAction || Boolean(isRunning && onShowOverview)
  const hasWindowGroup = hasWindowList && Boolean(onFocusWindow)
  const hasRecentGroup = hasRecentDocuments && Boolean(onOpenRecentDocument)
  const hasLauncherGroup = Boolean(onTogglePinned)
  const hasAppGroup = Boolean(onOptions) || Boolean(isRunning && onQuit)
  const trigger = typeof children === 'function' ? children(open) : children
  const pinActionLabel =
    launcherVariant === 'taskbar'
      ? isPinned
        ? 'Unpin from Taskbar'
        : 'Pin to Taskbar'
      : isPinned
        ? 'Remove from Dock'
        : 'Keep in Dock'

  return (
    <Popover
      open={open}
      onOpenChange={nextOpen => {
        if (!nextOpen) {
          setOpen(false)
        }
      }}
    >
      <PopoverTrigger
        nativeButton={false}
        render={
          // No layout class: a plain block wrapper lets the dock magnification
          // animate the button's size freely (a flex wrapper would stretch it).
          // context menu trigger requires a div wrapper
          <div
            onClickCapture={handleClickCapture}
            onContextMenu={handleContextMenu}
            onPointerCancel={clearLongPress}
            onPointerDown={handlePointerDown}
            onPointerLeave={clearLongPress}
            onPointerMove={handlePointerMove}
            onPointerUp={clearLongPress}
          />
        }
      >
        {trigger}
      </PopoverTrigger>

      <PopoverContent
        side="top"
        align="center"
        sideOffset={8}
        className={cn('a63-Menu-popup', 'w-auto min-w-40 gap-0 p-1')}
        data-slot="context-menu-content"
      >
        {isRunning ? (
          <>
            {isMinimized && onOpen && (
              <DockMenuItem
                onClick={() => {
                  onOpen()
                  close()
                }}
              >
                Open
              </DockMenuItem>
            )}
            {!isMinimized && onMinimize && (
              <DockMenuItem
                onClick={() => {
                  onMinimize()
                  close()
                }}
              >
                Minimize
              </DockMenuItem>
            )}
          </>
        ) : (
          onOpen && (
            <DockMenuItem
              onClick={() => {
                onOpen()
                close()
              }}
            >
              Open
            </DockMenuItem>
          )
        )}

        {isRunning && onShowOverview && (
          <DockMenuItem
            onClick={() => {
              onShowOverview()
              close()
            }}
          >
            Show All Windows
          </DockMenuItem>
        )}

        {hasWindowGroup && onFocusWindow && (
          <>
            {hasWindowActions && <DockMenuSeparator />}
            {windows.map(window => {
              const preview = getWindowPreview?.(window)
              return (
                <DockMenuItem
                  key={window.id}
                  onClick={() => {
                    onFocusWindow(window.id)
                    close()
                  }}
                >
                  <span className="min-w-0 flex-1 truncate">{preview?.title ?? window.title}</span>
                  {window.state === 'minimized' && (
                    <span className="text-muted-foreground text-xs">Minimized</span>
                  )}
                </DockMenuItem>
              )
            })}
          </>
        )}

        {hasRecentGroup && onOpenRecentDocument && (
          <>
            {(hasWindowActions || hasWindowGroup) && <DockMenuSeparator />}
            {recentDocuments.map(document => (
              <DockMenuItem
                key={document.id}
                onClick={() => {
                  onOpenRecentDocument(document)
                  close()
                }}
              >
                <span className="min-w-0 truncate">{document.title}</span>
              </DockMenuItem>
            ))}
          </>
        )}

        {hasLauncherGroup && onTogglePinned && (
          <>
            {(hasWindowActions || hasWindowGroup || hasRecentGroup) && <DockMenuSeparator />}
            <DockMenuItem
              onClick={() => {
                onTogglePinned()
                close()
              }}
            >
              {pinActionLabel}
            </DockMenuItem>
          </>
        )}

        {hasAppGroup && (
          <>
            {(hasWindowActions || hasWindowGroup || hasRecentGroup || hasLauncherGroup) && (
              <DockMenuSeparator />
            )}
            {onOptions && (
              <DockMenuItem
                onClick={() => {
                  onOptions()
                  close()
                }}
              >
                Options...
              </DockMenuItem>
            )}
            {isRunning && onQuit && (
              <DockMenuItem
                onClick={() => {
                  onQuit()
                  close()
                }}
              >
                Quit {appName}
              </DockMenuItem>
            )}
          </>
        )}
      </PopoverContent>
    </Popover>
  )
}

/** Menu-item-styled button for the dock popover */
function DockMenuItem({
  children,
  onClick,
  className,
}: {
  children: React.ReactNode
  onClick?: () => void
  className?: string
}) {
  const [highlighted, setHighlighted] = useState(false)

  return (
    <button
      className={cn(
        'a63-Menu-item',
        'group/menu-item flex w-full items-center gap-2 px-2 py-1.5 text-sm',
        className
      )}
      data-highlighted={highlighted ? '' : undefined}
      data-slot="context-menu-item"
      onBlur={() => setHighlighted(false)}
      onClick={onClick}
      onFocus={() => setHighlighted(true)}
      onPointerEnter={() => setHighlighted(true)}
      onPointerLeave={() => setHighlighted(false)}
      type="button"
    >
      {children}
    </button>
  )
}

function DockMenuSeparator() {
  return (
    <div
      className={cn('a63-Menu-separator', '-mx-1 my-1 h-px')}
      data-slot="context-menu-separator"
    />
  )
}

export const DockContextMenu = memo(DockContextMenuComponent)
