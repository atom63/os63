import { type IconName, Icons } from '@atom63/icons/icons'
import { Button } from '@atom63/ui-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { type KeyboardEvent, useLayoutEffect, useRef } from 'react'
import { AppIconRealistic } from '../../../components/desktop/items/icons/app-icon-realistic'
import { useOs63 } from '../../../provider'
import { APP_ICON_ASSETS } from '../../../theme-assets'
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

/** The icon the app has in the Dock, or the plain one of an app without a picture. */
function OverviewIcon({ appId, icon }: { appId: string; icon: AppPreviewMetadata['icon'] }) {
  if (APP_ICON_ASSETS[appId]) return <AppIconRealistic appId={appId} />
  if (icon && typeof icon !== 'string') return icon
  const Icon = typeof icon === 'string' && icon in Icons ? Icons[icon as IconName] : Icons.appWindow
  return <Icon className="size-5" />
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
      // eslint-disable-next-line atom63/no-inline-style -- the place comes from the windows on the desktop
      style={{
        borderRadius: `calc(var(--radius-2xl) * ${place.scale})`,
        height: place.height,
        left: place.x,
        top: place.y,
        width: place.width,
      }}
      type="button"
    >
      <span
        className={cn(
          'pointer-events-none absolute flex max-w-full items-center gap-2',
          isMac ? 'start-1/2 top-full -translate-x-1/2 pt-2' : 'start-0 bottom-full pb-2',
          'text-on-media-foreground text-shadow-on-media-strong text-sm font-semibold',
          'duration-fast ease-standard transition-opacity',
          !showsName && 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
        )}
        data-slot="window-overview-name"
      >
        <span className="drop-shadow-on-media-strong flex size-6 shrink-0 items-center justify-center">
          <OverviewIcon appId={appId} icon={preview.icon} />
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

  // The window in front is the first one to pick. On the way out, the focus is free again, so the
  // window that had it takes it back.
  useLayoutEffect(() => {
    if (!isOpen) return
    const layer = layerRef.current
    const front = useWindowManager.getState().focusedWindowId
    const target =
      layer?.querySelector<HTMLElement>(`[data-overview-window-id="${front}"]`) ??
      layer?.querySelector<HTMLElement>('button')
    target?.focus({ preventScroll: true })
    return () => {
      const focused = document.activeElement
      if (focused instanceof HTMLElement && layer?.contains(focused)) focused.blur()
    }
  }, [isOpen])

  const handleKeyDown = (event: KeyboardEvent) => {
    const from = event.target instanceof HTMLElement && event.target.dataset.overviewWindowId
    const next = from && getNextOverviewWindowId(placements, from, event.key)
    if (!next) return
    event.preventDefault()
    event.currentTarget
      .querySelector<HTMLElement>(`[data-overview-window-id="${next}"]`)
      ?.focus({ preventScroll: true })
  }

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
          onKeyDown={handleKeyDown}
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
                  <OverviewTarget
                    appId={window.appId}
                    isMac={isMac}
                    key={id}
                    onSelect={() => selectOverviewWindow(id)}
                    place={place}
                    preview={resolveWindowPreview(apps.get(window.appId), window)}
                    showsName={!isMac || isMobile || !supportsHover}
                    windowId={id}
                  />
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
