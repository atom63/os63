import { AnimatePresence, motion, useMotionValue } from 'motion/react'
import { type CSSProperties, useEffect, useMemo, useRef } from 'react'
import { cn } from '../../../core/cn'
import { useIsMobile } from '../../../core/hooks/use-mobile'
import { useSupportsHoverMagnify } from '../../../core/hooks/use-supports-hover-magnify'
import { useOs63 } from '../../../provider'
import { useDockSettings } from '../../../stores/dock-store'
import { useLauncherAppIds, useMinimizedWindowIds, useWindowManager } from '../../../windowing'
import type { LauncherFlyoutId } from '../launcher-flyout'
import {
  dockItemVariants,
  getDockHeight,
  LAUNCHER_ITEM_SHELL_CLASS,
  LAUNCHER_MOTION,
  LAUNCHER_SCROLL_CLASSES,
} from './config'
import { useIsDockMenuOpen } from './dock-menu'
import { AppsTrigger, DockItem, DockTrash, MinimizedWindow } from './items'
import { LauncherProvider } from './launcher-context'
import { Taskbar } from './taskbar'
import { useDockItemSize } from './use-dock-size'

interface DockProps {
  closeLauncherFlyout?: () => void
  openLauncherFlyout?: LauncherFlyoutId | null
  toggleLauncherFlyout?: (id: LauncherFlyoutId) => void
}

/** The launcher of the system in use: a Dock or a taskbar. */
export function Dock({ openLauncherFlyout = null, ...props }: DockProps) {
  const isTaskbar = useOs63().themeBehavior.launcher.variant === 'taskbar'
  const Launcher = isTaskbar ? Taskbar : MacDock
  return <Launcher openLauncherFlyout={openLauncherFlyout} {...props} />
}

function DockSeparator() {
  return (
    <motion.div
      animate={{ opacity: 1 }}
      aria-hidden
      className="text-foreground mx-1 h-[calc(var(--os-launcher-item-size)*0.8)] w-px shrink-0 self-center bg-current/20"
      data-slot="os-launcher-separator"
      exit={{ opacity: 0 }}
      initial={{ opacity: 0 }}
      layout="position"
      transition={LAUNCHER_MOTION}
    />
  )
}

interface MacDockProps {
  openLauncherFlyout: LauncherFlyoutId | null
  toggleLauncherFlyout?: (id: LauncherFlyoutId) => void
}

/** Apps, then the open apps that are not kept in the Dock, then minimized windows and the Trash. */
function MacDock({ openLauncherFlyout, toggleLauncherFlyout }: MacDockProps) {
  const isMobile = useIsMobile()
  const supportsHover = useSupportsHoverMagnify()
  const { desktopAppId, desktopFiles, themeBehavior } = useOs63()
  const behavior = themeBehavior.launcher
  const itemSize = useDockItemSize()
  const magnification = useDockSettings(state => state.magnification)
  const minimizesIntoAppIcon = useDockSettings(state => state.minimizesIntoAppIcon)
  const isOverviewOpen = useWindowManager(state => state.isOverviewOpen)
  const pinnedAppIds = useLauncherAppIds('pinned')
  const apps = useWindowManager(state => state.apps)
  const openAppIds = useLauncherAppIds('floating')
  // A phone's Dock has no room for a panel of the system, which has a Close button there.
  const floatingAppIds = isMobile ? openAppIds.filter(id => !apps.get(id)?.isHelper) : openAppIds
  const minimizedWindowIds = useMinimizedWindowIds()

  const magnifies = behavior.showMagnification && magnification > 0 && supportsHover && !isMobile
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY)
  const launcher = useMemo(
    () => ({
      behavior,
      isMobile,
      itemSize,
      magnifiedSize: magnifies ? itemSize + magnification : itemSize,
      mouseX,
    }),
    [behavior, isMobile, itemSize, magnification, magnifies, mouseX]
  )

  // An icon stays big while its menu is open, although the pointer leaves the Dock for the menu.
  const panelRef = useRef<HTMLDivElement>(null)
  const isMenuOpen = useIsDockMenuOpen()
  const rest = () => mouseX.set(Number.POSITIVE_INFINITY)
  useEffect(() => {
    if (!isMenuOpen && !panelRef.current?.matches(':hover')) {
      mouseX.set(Number.POSITIVE_INFINITY)
    }
  }, [isMenuOpen, mouseX])

  const trash = desktopFiles?.trash
  const hasPlaces = !minimizesIntoAppIcon && !isMobile
  // The app behind the desktop comes first, and the others after the Apps button.
  const firstAppIds = pinnedAppIds.filter(id => id === desktopAppId)
  const otherAppIds = pinnedAppIds.filter(id => id !== desktopAppId)
  const renderPinned = (appIds: string[]) =>
    appIds.map(appId => (
      <motion.div className={LAUNCHER_ITEM_SHELL_CLASS} key={appId} layout="position">
        <DockItem appId={appId} />
      </motion.div>
    ))

  return (
    <LauncherProvider value={launcher}>
      <div
        className={cn(
          'pointer-events-none relative flex items-end justify-center px-2 pb-1.5',
          isMobile && 'w-full min-w-0 pb-[max(--spacing(1.5),env(safe-area-inset-bottom))]'
        )}
        data-dock-presence={themeBehavior.dockPresence}
        data-launcher-placement={behavior.placement}
        data-launcher-variant={behavior.variant}
        data-overview-open={isOverviewOpen ? '' : undefined}
        data-slot="os-launcher-container"
        style={
          {
            '--os-launcher-height': `${getDockHeight(itemSize)}px`,
            '--os-launcher-icon-size': '100%',
            '--os-launcher-item-size': `${itemSize}px`,
          } as CSSProperties
        }
      >
        <div
          className={cn(
            'border-foreground/10 bg-popover/35 shadow-elevation-2 pointer-events-auto flex min-h-0 rounded-[var(--a63-glass-radius)] border p-1.5 [backdrop-filter:var(--a63-glass-backdrop)]',
            isMobile && cn('box-border w-fit', LAUNCHER_SCROLL_CLASSES)
          )}
          data-launcher-icon-presentation={behavior.iconPresentation}
          data-launcher-variant={behavior.variant}
          data-slot="os-launcher"
          onMouseLeave={() => {
            if (!isMenuOpen) rest()
          }}
          onMouseMove={event => {
            if (magnifies && !isMenuOpen) mouseX.set(event.clientX)
          }}
          ref={panelRef}
        >
          <div
            aria-label="Dock"
            className={cn(
              // The row keeps the height of the icons at rest. The ones that grow rise out of it.
              'flex h-[var(--os-launcher-item-size)] items-end gap-1',
              isMobile ? 'mx-auto w-max shrink-0' : 'min-w-0'
            )}
            data-slot="os-launcher-track"
            role="toolbar"
          >
            {renderPinned(firstAppIds)}
            {toggleLauncherFlyout && (
              <motion.div className={LAUNCHER_ITEM_SHELL_CLASS} layout="position">
                <AppsTrigger
                  isActive={openLauncherFlyout === 'start-menu'}
                  onToggle={() => toggleLauncherFlyout('start-menu')}
                />
              </motion.div>
            )}
            {renderPinned(otherAppIds)}

            <AnimatePresence initial={false} mode="popLayout">
              {floatingAppIds.length > 0 && pinnedAppIds.length > 0 && (
                <DockSeparator key="separator" />
              )}
              {floatingAppIds.map(appId => (
                <motion.div
                  animate="visible"
                  className={LAUNCHER_ITEM_SHELL_CLASS}
                  exit="exit"
                  initial="hidden"
                  key={appId}
                  layout="position"
                  transition={{ layout: LAUNCHER_MOTION }}
                  variants={dockItemVariants}
                >
                  <DockItem appId={appId} />
                </motion.div>
              ))}
            </AnimatePresence>

            {(trash || (hasPlaces && minimizedWindowIds.length > 0)) && <DockSeparator />}
            {hasPlaces && (
              <div className="-me-1 flex items-end" data-slot="os-launcher-windows">
                <AnimatePresence initial={false}>
                  {minimizedWindowIds.map(windowId => (
                    <MinimizedWindow key={windowId} windowId={windowId} />
                  ))}
                </AnimatePresence>
                <span
                  aria-hidden
                  className="h-[var(--os-launcher-item-size)] w-0"
                  data-minimized-windows-end=""
                />
              </div>
            )}
            {desktopFiles && trash && (
              <motion.div className={LAUNCHER_ITEM_SHELL_CLASS} layout="position">
                <DockTrash files={desktopFiles} trash={trash} />
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </LauncherProvider>
  )
}
