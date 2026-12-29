import { Icons } from '@atom63/icons/icons'
import { Button } from '@atom63/ui-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Fragment, useEffect, useLayoutEffect, useRef } from 'react'
import { useOs63 } from '../../../provider'
import { cn } from '../../core/cn'
import { useIsMobile } from '../../core/hooks/use-mobile'
import { useSupportsHoverMagnify } from '../../../core/hooks/use-supports-hover-magnify'
import { useWindowConstraintArea } from '../../core/hooks/use-window-constraint-area'
import { OVERVIEW_Z_INDEX } from '../../core/overview-stack'
import type { AppPreviewMetadata } from '../../core/types'
import { getNextOverviewWindowId, type OverviewPlacement } from '../../core/window-overview-layout'
import { resolveWindowPreview } from '../../core/window-preview'
import { WINDOW_TRANSITION } from '../../core/window-transitions'
import { useWindowOverviewLayout } from './hooks/use-window-overview-layout'
import { useWindowManager } from './stores/window-manager'
import { useOverviewWindows } from './stores/window-manager-selectors'
import { WindowAppIcon } from './window-app-icon'

function getFocusedTargetId(): string | undefined {
  const focused = document.activeElement
  return focused instanceof HTMLElement ? focused.dataset.overviewWindowId : undefined
}

interface OverviewTargetProps {
  appId: string
  isMac: boolean
  onSelect: () => void
  place: OverviewPlacement
  preview: AppPreviewMetadata
  showsName: boolean
  windowId: string
}

/** Lies over a window in the overview: its outline, its name, and the press that picks it. */
function OverviewTarget({
  appId,
  isMac,
  onSelect,
  place,
  preview,
  showsName,
  windowId,
}: OverviewTargetProps) {
  const targetRef = useRef<HTMLButtonElement>(null)

  // The outline follows the window's own corner, which the theme sets, at the size it has here.
  useLayoutEffect(() => {
    const target = targetRef.current
    const frame = document
      .querySelector(`[data-window-frame][data-window-id="${CSS.escape(windowId)}"]`)
      ?.querySelector('[data-slot="window"]')
    if (!target || !frame) return
    const corner = Number.parseFloat(getComputedStyle(frame).borderTopLeftRadius) || 0
    target.style.borderRadius = `${corner * place.scale}px`
  }, [place.scale, windowId])

  return (
    <button
      aria-label={preview.title}
      className={cn(
        'group pointer-events-auto absolute m-0 cursor-default border-0 bg-transparent p-0',
        'duration-fast ease-standard outline-4 outline-transparent transition-[outline-color] outline-solid',
        'hover:outline-foreground/25 focus-visible:outline-foreground/60'
      )}
      data-overview-window-id={windowId}
      data-slot="window-overview-target"
      onClick={onSelect}
      ref={targetRef}
      // eslint-disable-next-line atom63/no-inline-style -- the place comes from the windows on the desktop
      style={{
        height: place.height,
        left: place.x,
        top: place.y,
        width: place.width,
      }}
      type="button"
    >
      <span
        className={cn(
          'pointer-events-none absolute flex max-w-full items-center gap-1.5',
          isMac ? 'start-1/2 top-full mt-2 -translate-x-1/2' : 'start-0 bottom-full mb-2',
          'bg-popover/75 text-popover-foreground rounded-full py-0.5 ps-1 pe-2.5 text-sm font-medium [backdrop-filter:var(--a63-glass-backdrop)]',
          'duration-fast ease-standard transition-opacity',
          !showsName && 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
        )}
        data-slot="window-overview-name"
      >
        <span className="flex size-5 shrink-0 items-center justify-center">
          <WindowAppIcon appId={appId} className="size-5" icon={preview.icon} />
        </span>
        <span className="truncate">{preview.title}</span>
      </span>
    </button>
  )
}

/** All open windows side by side: Mission Control on a Mac, Task View on Windows. */
export function WindowOverview() {
  const isOpen = useWindowManager(state => state.isOverviewOpen)
  const appId = useWindowManager(state => state.overviewAppId)
  const closeWindow = useWindowManager(state => state.closeWindow)
  const closeOverview = useWindowManager(state => state.closeOverview)
  const selectOverviewWindow = useWindowManager(state => state.selectOverviewWindow)
  const apps = useWindowManager(state => state.apps)
  const windows = useOverviewWindows()
  const placements = useWindowOverviewLayout(windows, isOpen)
  const { insets } = useWindowConstraintArea()
  const isMac = useOs63().themeBehavior.launcher.variant === 'dock'
  const isMobile = useIsMobile()
  const supportsHover = useSupportsHoverMagnify()
  const prefersReducedMotion = useReducedMotion()
  const layerRef = useRef<HTMLDivElement>(null)
  const fade = {
    animate: { opacity: 1 },
    exit: { opacity: 0, transition: { duration: prefersReducedMotion ? 0 : 0.1 } },
    initial: { opacity: 0 },
  }

  const focusTarget = (windowId: string | null) => {
    const layer = layerRef.current
    const target =
      layer?.querySelector<HTMLElement>(`[data-overview-window-id="${windowId}"]`) ??
      layer?.querySelector<HTMLElement>('button')
    target?.focus({ preventScroll: true })
  }

  // The window in front is the first one to pick, also after the windows on show have changed.
  useLayoutEffect(() => {
    if (!isOpen || getFocusedTargetId()) return
    focusTarget(useWindowManager.getState().focusedWindowId)
  }, [appId, isOpen, windows])

  // On the way out, the window in front takes the focus, unless something in it had it before.
  useLayoutEffect(() => {
    if (!isOpen) return
    const layer = layerRef.current
    return () => {
      const focused = document.activeElement
      if (focused instanceof HTMLElement && layer?.contains(focused)) focused.blur()
      requestAnimationFrame(() => {
        const { focusedWindowId, isOverviewOpen } = useWindowManager.getState()
        if (isOverviewOpen || document.activeElement !== document.body) return
        document
          .querySelector<HTMLElement>(`[data-window-id="${focusedWindowId}"]`)
          ?.focus({ preventScroll: true })
      })
    }
  }, [isOpen])

  // The arrow keys go from window to window, wherever the focus was left, a menu aside.
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (event: KeyboardEvent) => {
      const hasModifier = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
      if (event.defaultPrevented || hasModifier || !event.key.startsWith('Arrow')) return
      if (document.activeElement?.closest('[role="menu"]')) return
      event.preventDefault()
      const from = getFocusedTargetId()
      if (!from) focusTarget(useWindowManager.getState().focusedWindowId)
      const next = from && getNextOverviewWindowId(placements, from, event.key)
      if (next) focusTarget(next)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, placements])

  const appName = appId && apps.get(appId)?.name
  const systemName = isMac ? 'Mission Control' : 'Task View'
  const windowsById = new Map(windows.map(window => [window.id, window]))

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          {...fade}
          aria-hidden
          className={cn('fixed inset-0', !isMac && 'bg-(--a63-scrim)')}
          data-slot="window-overview-backdrop"
          key="backdrop"
          onClick={closeOverview}
          // eslint-disable-next-line atom63/no-inline-style -- the layer of the overview
          style={{ zIndex: OVERVIEW_Z_INDEX.backdrop }}
          transition={{ type: 'tween', ...WINDOW_TRANSITION.overview }}
        />
      )}
      {isOpen && (
        <motion.div
          {...fade}
          aria-label={appName ? `${appName} windows` : systemName}
          className="pointer-events-none fixed inset-0"
          data-slot="window-overview"
          key="overview"
          ref={layerRef}
          role="dialog"
          // eslint-disable-next-line atom63/no-inline-style -- the layer of the overview
          style={{ zIndex: OVERVIEW_Z_INDEX.label }}
          transition={{
            type: 'tween',
            ...WINDOW_TRANSITION.fast,
            // The outlines and the names arrive with the windows, not before them.
            delay: prefersReducedMotion ? 0 : WINDOW_TRANSITION.overview.duration * 0.8,
          }}
        >
          <div
            className="absolute inset-x-0"
            // eslint-disable-next-line atom63/no-inline-style -- the window stage, measured
            style={{ bottom: insets.bottomInset, top: insets.topInset }}
          >
            {/* In rows, as they stand, so that Tab goes from one to the next. */}
            {Array.from(placements, ([id, place]) => {
              const window = windowsById.get(id)
              return (
                window && (
                  <Fragment key={id}>
                    <OverviewTarget
                      appId={window.appId}
                      isMac={isMac}
                      onSelect={() => selectOverviewWindow(id)}
                      place={place}
                      preview={resolveWindowPreview(apps.get(window.appId), window)}
                      showsName={!isMac || isMobile || !supportsHover}
                      windowId={id}
                    />
                    {/* A phone's windows have no title bar buttons to close them with. */}
                    {isMobile && (
                      <div
                        className="absolute -translate-x-1/2 -translate-y-1/2"
                        // eslint-disable-next-line atom63/no-inline-style -- on the corner of the window, clear of its toolbar
                        style={{ left: place.x + place.width, top: place.y }}
                      >
                        <Button
                          aria-label={`Close ${resolveWindowPreview(apps.get(window.appId), window).title}`}
                          className="pointer-events-auto"
                          onClick={() => closeWindow(id)}
                          shape="round"
                          size="icon-xs"
                          variant="raised"
                        >
                          <Icons.close aria-hidden />
                        </Button>
                      </div>
                    )}
                  </Fragment>
                )
              )
            })}
            {windows.length === 0 && (
              <p className="text-on-media-foreground text-shadow-on-media absolute inset-x-0 top-1/2 -translate-y-1/2 text-center text-sm font-semibold">
                No open windows
              </p>
            )}
          </div>
          <div
            className={cn(
              'absolute inset-x-0 flex justify-center',
              isMac ? 'top-0 pt-1' : 'sr-only top-0'
            )}
          >
            <Button
              className="pointer-events-auto"
              onClick={closeOverview}
              size="xs"
              tone="neutral"
              variant="ghost"
            >
              Desktop
            </Button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
