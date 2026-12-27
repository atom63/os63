import { AnimatePresence, motion, useMotionValue } from 'motion/react'
import { type CSSProperties, useEffect } from 'react'
import { cn } from '../../../core/cn'
import { useIsMobile } from '../../../core/hooks/use-mobile'
import { useSupportsHoverMagnify } from '../../../core/hooks/use-supports-hover-magnify'
import { useOs63 } from '../../../provider'
import { useLauncherAppIds, useWindowManager } from '../../../windowing'
import type { LauncherFlyoutId } from '../launcher-flyout'
import {
  DOCK_CONFIG,
  dockItemVariants,
  LAUNCHER_ITEM_SHELL_CLASS,
  LAUNCHER_MOTION,
  LAUNCHER_SCROLL_CLASSES,
} from './config'
import { useAnyDockMenuOpen } from './context-menu'
import { AppsTrigger, DockItem, TaskViewTrigger } from './items'
import {
  NotificationCenterPanel,
  QuickSettingsPanel,
  TaskbarLayout,
  TaskbarSearch,
  TaskbarSystemArea,
  TaskbarWidgetsEntry,
  TaskbarWidgetsPanel,
} from './taskbar/index'

interface DockProps {
  closeLauncherFlyout?: () => void
  openLauncherFlyout?: LauncherFlyoutId | null
  toggleLauncherFlyout?: (id: LauncherFlyoutId) => void
}

export function Dock({
  closeLauncherFlyout,
  openLauncherFlyout = null,
  toggleLauncherFlyout,
}: DockProps) {
  const isMobile = useIsMobile()
  const supportsHoverMagnify = useSupportsHoverMagnify()
  const { themeBehavior } = useOs63()
  const launcherBehavior = themeBehavior.launcher
  const appsLauncherBehavior = themeBehavior.appCenter
  const launcherVariant = launcherBehavior.variant
  const isTaskbar = launcherVariant === 'taskbar'
  const isMobileDock = isMobile && !isTaskbar
  const usesLauncherHorizontalScroll = isTaskbar || isMobileDock
  const shouldCenterTaskbar = isTaskbar && !isMobile
  const shouldMagnify =
    launcherBehavior.showMagnification && !isTaskbar && supportsHoverMagnify && !isMobile
  const launcherItemAlign = isTaskbar ? 'items-center' : 'items-end'
  const disableLauncherLayout = isTaskbar
  const isStartMenuOpen = openLauncherFlyout === 'start-menu'
  const isOverviewOpen = useWindowManager(state => state.isOverviewOpen)

  const pinnedAppIds = useLauncherAppIds('pinned')
  const floatingAppIds = useLauncherAppIds('floating')
  const showDivider = pinnedAppIds.length > 0 && floatingAppIds.length > 0

  const mouseX = useMotionValue(Number.POSITIVE_INFINITY)
  const isHoveredMotion = useMotionValue(0)

  // While a dock context menu is open, the magnified icon must stay magnified
  // even though the cursor leaves the dock panel to reach the menu (which is
  // portaled above the dock). Skipping the leave-reset while open removes the
  // shrink→re-magnify flicker on the icon→menu traversal; once the menu closes
  // we clear the frozen magnification so icons settle back to rest.
  const anyDockMenuOpen = useAnyDockMenuOpen()
  useEffect(() => {
    if (shouldMagnify && !anyDockMenuOpen) {
      isHoveredMotion.set(0)
      mouseX.set(Number.POSITIVE_INFINITY)
    }
  }, [anyDockMenuOpen, shouldMagnify, isHoveredMotion, mouseX])

  const launcherItemSize = isTaskbar ? DOCK_CONFIG.taskbarItemSize : DOCK_CONFIG.baseItemSize
  const launcherStyle = isTaskbar
    ? undefined
    : ({
        '--os-launcher-height': `${DOCK_CONFIG.panelHeight}px`,
        '--os-launcher-item-size': `${DOCK_CONFIG.baseItemSize}px`,
        '--os-launcher-icon-size': '100%',
      } as CSSProperties)

  const launcherApps = (
    <div
      className={cn(
        'flex min-h-0 gap-2',
        launcherItemAlign,
        isTaskbar || isMobileDock ? 'shrink-0' : 'min-w-0'
      )}
      data-slot="os-launcher-apps"
    >
      {pinnedAppIds.map(appId => (
        <motion.div
          className={LAUNCHER_ITEM_SHELL_CLASS}
          key={appId}
          layout={disableLauncherLayout ? false : 'position'}
        >
          <DockItem
            appId={appId}
            isFixedSize={!shouldMagnify}
            isMobile={isMobile}
            launcherBehavior={launcherBehavior}
            launcherItemSize={launcherItemSize}
            mouseX={mouseX}
            {...DOCK_CONFIG}
          />
        </motion.div>
      ))}

      <AnimatePresence>
        {showDivider && (
          <motion.div
            animate={{ opacity: 1 }}
            aria-hidden="true"
            className="bg-border/50 h-[var(--os-launcher-item-size)] w-px shrink-0 self-center"
            exit={{ opacity: 0 }}
            initial={{ opacity: 0 }}
            layout={disableLauncherLayout ? false : 'position'}
            transition={LAUNCHER_MOTION}
          />
        )}
      </AnimatePresence>

      <AnimatePresence mode="popLayout">
        {floatingAppIds.map(appId => (
          <motion.div
            animate="visible"
            className={LAUNCHER_ITEM_SHELL_CLASS}
            exit="exit"
            initial="hidden"
            key={appId}
            layout={disableLauncherLayout ? false : 'position'}
            transition={{
              layout: LAUNCHER_MOTION,
            }}
            variants={dockItemVariants}
          >
            <DockItem
              appId={appId}
              isFixedSize={!shouldMagnify}
              isMobile={isMobile}
              launcherBehavior={launcherBehavior}
              launcherItemSize={launcherItemSize}
              mouseX={mouseX}
              {...DOCK_CONFIG}
            />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )

  const launcherCenterZone = (
    <>
      {toggleLauncherFlyout ? (
        <div className={LAUNCHER_ITEM_SHELL_CLASS}>
          <AppsTrigger
            isActive={isStartMenuOpen}
            launcherBehavior={launcherBehavior}
            launcherVariant={appsLauncherBehavior.variant}
            baseItemSize={DOCK_CONFIG.baseItemSize}
            distance={DOCK_CONFIG.distance}
            isFixedSize={!shouldMagnify}
            isMobile={isMobile}
            itemSize={launcherItemSize}
            magnification={DOCK_CONFIG.magnification}
            mouseX={mouseX}
            onToggle={() => toggleLauncherFlyout('start-menu')}
            spring={DOCK_CONFIG.spring}
          />
        </div>
      ) : null}

      {isTaskbar && launcherBehavior.showSearch && toggleLauncherFlyout ? (
        <TaskbarSearch
          isAppsLauncherOpen={isStartMenuOpen}
          onToggleAppsLauncher={() => toggleLauncherFlyout('start-menu')}
        />
      ) : null}

      <div className={LAUNCHER_ITEM_SHELL_CLASS}>
        <TaskViewTrigger
          baseItemSize={DOCK_CONFIG.baseItemSize}
          distance={DOCK_CONFIG.distance}
          isFixedSize={!shouldMagnify}
          isMobile={isMobile}
          itemSize={launcherItemSize}
          launcherBehavior={launcherBehavior}
          magnification={DOCK_CONFIG.magnification}
          mouseX={mouseX}
          spring={DOCK_CONFIG.spring}
        />
      </div>

      {launcherApps}
    </>
  )

  const taskbarSystemArea =
    isTaskbar && launcherBehavior.showSystemTray ? (
      <TaskbarSystemArea
        isNotificationCenterOpen={openLauncherFlyout === 'notifications'}
        isQuickSettingsOpen={openLauncherFlyout === 'quick-settings'}
        onToggleQuickSettings={() => toggleLauncherFlyout?.('quick-settings')}
        onToggleNotificationCenter={() => toggleLauncherFlyout?.('notifications')}
      />
    ) : null

  const launcherToolbar = shouldCenterTaskbar ? (
    <TaskbarLayout
      center={launcherCenterZone}
      left={
        <TaskbarWidgetsEntry
          isOpen={openLauncherFlyout === 'widgets'}
          onToggle={() => toggleLauncherFlyout?.('widgets')}
        />
      }
      right={taskbarSystemArea}
    />
  ) : (
    <>
      {isTaskbar ? (
        <TaskbarWidgetsEntry
          isOpen={openLauncherFlyout === 'widgets'}
          onToggle={() => toggleLauncherFlyout?.('widgets')}
        />
      ) : null}

      <div
        className={cn(
          'flex gap-2',
          shouldCenterTaskbar && !usesLauncherHorizontalScroll
            ? 'min-w-0 flex-1 items-center justify-center'
            : cn('shrink-0', launcherItemAlign)
        )}
        data-slot={isTaskbar ? 'os-launcher-center' : 'os-launcher-apps'}
        data-taskbar-zone={isTaskbar ? 'center' : undefined}
      >
        {launcherCenterZone}
      </div>

      {taskbarSystemArea}
    </>
  )

  return (
    <div
      className={cn(
        'pointer-events-none relative flex items-end justify-center',
        isTaskbar ? 'px-0' : 'px-2',
        isTaskbar ? 'pb-0' : 'pb-2',
        usesLauncherHorizontalScroll && 'w-full min-w-0'
      )}
      data-dock-presence={themeBehavior.dockPresence}
      data-launcher-placement={launcherBehavior.placement}
      data-launcher-variant={launcherVariant}
      data-overview-open={isOverviewOpen ? '' : undefined}
      data-slot="os-launcher-container"
      style={launcherStyle}
    >
      <motion.div
        className={cn(
          'border-border/50 bg-card/60 shadow-elevation-2 duration-fast ease-overlay pointer-events-auto flex min-h-0 gap-2 rounded-2xl border p-2 backdrop-blur-2xl backdrop-saturate-150 transition-[background,border-color,box-shadow,filter,opacity,transform] motion-reduce:transition-none',
          launcherItemAlign,
          isOverviewOpen && 'border-primary/25 bg-card/75 saturate-90',
          isTaskbar && 'w-full max-w-none rounded-none border-x-0 border-b-0',
          isMobileDock && 'w-full min-w-0',
          usesLauncherHorizontalScroll &&
            cn('box-border min-w-0 overflow-y-hidden', LAUNCHER_SCROLL_CLASSES, 'w-full'),
          !usesLauncherHorizontalScroll && 'overflow-visible'
        )}
        data-launcher-show-badges={String(launcherBehavior.showBadges)}
        data-launcher-show-magnification={String(shouldMagnify)}
        data-launcher-show-search={String(launcherBehavior.showSearch)}
        data-launcher-show-start-button={String(launcherBehavior.showStartButton)}
        data-launcher-show-system-tray={String(launcherBehavior.showSystemTray)}
        data-launcher-icon-presentation={launcherBehavior.iconPresentation}
        data-launcher-variant={launcherVariant}
        data-slot="os-launcher"
        onMouseLeave={() => {
          // Keep the icon magnified while its menu is open so moving the cursor
          // from the icon into the (portaled) menu doesn't un-magnify and flicker.
          if (shouldMagnify && !anyDockMenuOpen) {
            isHoveredMotion.set(0)
            mouseX.set(Number.POSITIVE_INFINITY)
          }
        }}
        onMouseMove={e => {
          if (shouldMagnify) {
            isHoveredMotion.set(1)
            mouseX.set(e.pageX)
          }
        }}
        role={usesLauncherHorizontalScroll ? 'toolbar' : undefined}
        style={usesLauncherHorizontalScroll ? { WebkitOverflowScrolling: 'touch' } : undefined}
      >
        {usesLauncherHorizontalScroll ? (
          <div
            className={cn(
              'flex h-full gap-2',
              launcherItemAlign,
              shouldCenterTaskbar ? 'w-full min-w-0' : 'w-max shrink-0'
            )}
            data-slot="os-launcher-track"
          >
            {launcherToolbar}
          </div>
        ) : (
          <div
            className={cn(
              // Pin the row to the resting item height and let magnified icons
              // overflow upward (items-end) so proximity magnification never
              // grows the dock panel itself.
              'flex h-[var(--os-launcher-item-size)] min-w-0 items-end gap-2 overflow-visible'
            )}
            data-slot="os-launcher-scroll"
            role="toolbar"
          >
            {launcherToolbar}
          </div>
        )}
      </motion.div>

      {isTaskbar ? (
        <>
          <TaskbarWidgetsPanel
            onClose={() => closeLauncherFlyout?.()}
            open={openLauncherFlyout === 'widgets'}
          />
          <NotificationCenterPanel
            anchor="taskbar"
            onClose={() => closeLauncherFlyout?.()}
            open={openLauncherFlyout === 'notifications'}
          />
          <QuickSettingsPanel
            anchor="taskbar"
            onClose={() => closeLauncherFlyout?.()}
            open={openLauncherFlyout === 'quick-settings'}
          />
        </>
      ) : null}
    </div>
  )
}
