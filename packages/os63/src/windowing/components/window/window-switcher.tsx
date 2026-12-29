import { type IconName, Icons } from '@atom63/icons/icons'
import { ScrollArea } from '@atom63/ui-react'
import { AnimatePresence, motion } from 'motion/react'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../core/cn'
import type {
  AppDefinition,
  AppPreviewMetadata,
  Window as OsWindow,
  RecentAppEntry,
} from '../../core/types'
import { resolveWindowPreview } from '../../core/window-preview'
import { useWindowManager } from './stores/window-manager'

interface RunningApp {
  app: AppDefinition
  hasMinimizedWindow: boolean
  topWindow: OsWindow
  windowCount: number
}

function isTextInput(el: Element | null): boolean {
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return true
  if (el instanceof HTMLElement && el.isContentEditable) return true
  return false
}

function isIconName(value: unknown): value is IconName {
  return typeof value === 'string' && value in Icons
}

function renderPreviewIcon(preview: AppPreviewMetadata): ReactNode {
  if (isIconName(preview.icon)) {
    const Icon = Icons[preview.icon]
    return <Icon className="size-12" />
  }

  if (preview.icon && typeof preview.icon !== 'string') {
    return preview.icon
  }

  return <Icons.appWindow className="size-12" />
}

function getRunningApps(
  apps: Map<string, AppDefinition>,
  windows: Map<string, OsWindow>,
  recentApps: RecentAppEntry[]
): RunningApp[] {
  const byApp = new Map<string, RunningApp>()

  for (const window of windows.values()) {
    const app = apps.get(window.appId)
    if (!app) {
      continue
    }

    const current = byApp.get(app.id)
    if (!current || window.zIndex > current.topWindow.zIndex) {
      byApp.set(app.id, {
        app,
        topWindow: window,
        windowCount: (current?.windowCount ?? 0) + 1,
        hasMinimizedWindow: (current?.hasMinimizedWindow ?? false) || window.state === 'minimized',
      })
    } else {
      current.windowCount += 1
      current.hasMinimizedWindow = current.hasMinimizedWindow || window.state === 'minimized'
    }
  }

  const recencyRank = new Map(recentApps.map((entry, index) => [entry.appId, index]))

  return Array.from(byApp.values()).sort((a, b) => {
    const aRank = recencyRank.get(a.app.id) ?? Number.POSITIVE_INFINITY
    const bRank = recencyRank.get(b.app.id) ?? Number.POSITIVE_INFINITY
    if (aRank !== bRank) {
      return aRank - bRank
    }
    return b.topWindow.zIndex - a.topWindow.zIndex
  })
}

const focusWindow = (windowId: string) => useWindowManager.getState().focusWindow(windowId)

export function WindowSwitcher() {
  const apps = useWindowManager(state => state.apps)
  const windows = useWindowManager(state => state.windows)
  const recentApps = useWindowManager(state => state.recentApps)
  const [isOpen, setIsOpen] = useState(false)
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null)

  const runningApps = useMemo(
    () => getRunningApps(apps, windows, recentApps),
    [apps, windows, recentApps]
  )

  const runningAppIds = useMemo(() => runningApps.map(entry => entry.app.id), [runningApps])
  const runningAppIdsRef = useRef<string[]>([])
  const selectedAppIdRef = useRef<string | null>(null)
  const isOpenRef = useRef(false)

  useEffect(() => {
    runningAppIdsRef.current = runningAppIds
  }, [runningAppIds])

  useEffect(() => {
    selectedAppIdRef.current = selectedAppId
  }, [selectedAppId])

  useEffect(() => {
    isOpenRef.current = isOpen
  }, [isOpen])

  useEffect(() => {
    if (runningAppIds.length === 0 && isOpen) {
      setIsOpen(false)
      setSelectedAppId(null)
    }
  }, [runningAppIds.length, isOpen])

  useEffect(() => {
    const commitSelection = () => {
      const selected = selectedAppIdRef.current
      if (selected) {
        const entry = getRunningApps(
          useWindowManager.getState().apps,
          useWindowManager.getState().windows,
          useWindowManager.getState().recentApps
        ).find(app => app.app.id === selected)
        if (entry) {
          focusWindow(entry.topWindow.id)
        }
      }
      setIsOpen(false)
      setSelectedAppId(null)
    }

    const selectNextApp = (direction: 1 | -1) => {
      const ids = runningAppIdsRef.current
      if (ids.length === 0) {
        return
      }

      const focusedWindow = useWindowManager.getState().focusedWindowId
        ? useWindowManager.getState().windows.get(useWindowManager.getState().focusedWindowId ?? '')
        : undefined
      const currentAppId = selectedAppIdRef.current ?? focusedWindow?.appId ?? ids[0]
      const currentIndex = Math.max(0, ids.indexOf(currentAppId))
      const nextIndex = (currentIndex + direction + ids.length) % ids.length
      setSelectedAppId(ids[nextIndex])
      setIsOpen(true)
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (isTextInput(document.activeElement)) {
        return
      }

      if ((event.metaKey || event.ctrlKey) && event.key === 'Tab') {
        event.preventDefault()
        selectNextApp(event.shiftKey ? -1 : 1)
        return
      }

      if (isOpenRef.current && event.key === 'Escape') {
        event.preventDefault()
        setIsOpen(false)
        setSelectedAppId(null)
      }
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      if (!isOpenRef.current) {
        return
      }

      if (event.key === 'Meta' || event.key === 'Control') {
        commitSelection()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  const selectedApp = selectedAppId
    ? runningApps.find(entry => entry.app.id === selectedAppId)
    : runningApps[0]
  const selectedPreview = selectedApp
    ? resolveWindowPreview(selectedApp.app, selectedApp.topWindow)
    : undefined

  return (
    <AnimatePresence>
      {isOpen && runningApps.length > 0 && (
        <motion.div
          animate={{ opacity: 1 }}
          className="pointer-events-none fixed inset-0 z-[var(--z-layer-switcher)] flex items-center justify-center p-6"
          exit={{ opacity: 0 }}
          initial={{ opacity: 0 }}
          transition={{ duration: 0.12, ease: [0.16, 1, 0.3, 1] }}
        >
          <motion.div
            animate={{ scale: 1, y: 0 }}
            className="pointer-events-auto relative flex flex-col items-center"
            exit={{ scale: 0.98, y: 8 }}
            initial={{ scale: 0.98, y: 8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="border-on-media-foreground/15 bg-on-media-surface-strong text-on-media-foreground shadow-elevation-4 flex max-w-[min(42rem,calc(100vw-2rem))] overflow-clip rounded-3xl border backdrop-blur-2xl">
              <ScrollArea orientation="horizontal" showScrollbarOnHover>
                <div className="flex w-max items-center gap-1 p-3">
                  {runningApps.map(entry => {
                    const isSelected = entry.app.id === selectedApp?.app.id
                    const preview = resolveWindowPreview(entry.app, entry.topWindow)
                    return (
                      <button
                        className={cn(
                          'focus-visible:outline-on-media-foreground/80 duration-fast ease-standard flex size-19 shrink-0 items-center justify-center rounded-xl p-1.5 transition-[background-color,box-shadow,transform] focus-visible:outline-2 focus-visible:outline-solid',
                          isSelected
                            ? 'bg-on-media-foreground/20 ring-on-media-foreground/60 ring-[3px]'
                            : 'hover:bg-on-media-foreground/10'
                        )}
                        key={entry.app.id}
                        onClick={() => {
                          focusWindow(entry.topWindow.id)
                          setIsOpen(false)
                          setSelectedAppId(null)
                        }}
                        onMouseEnter={() => setSelectedAppId(entry.app.id)}
                        type="button"
                      >
                        <span className="flex size-16 items-center justify-center [&_svg]:size-12">
                          {renderPreviewIcon(preview)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </ScrollArea>
            </div>

            {selectedPreview && (
              <div className="border-on-media-foreground/15 bg-on-media-surface-strong text-on-media-foreground shadow-elevation-4 mt-2 max-w-40 truncate rounded-full border px-3 py-1 text-xs font-bold">
                {selectedPreview.title}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
