import { AnimatePresence, motion, useMotionValue } from 'motion/react'
import { useMemo } from 'react'
import { cn } from '../../../../core/cn'
import { useIsMobile } from '../../../../core/hooks/use-mobile'
import { AgentStatusItem } from '../../../../desktop-agent'
import { useOs63 } from '../../../../provider'
import { useTaskbarSettings } from '../../../../stores/taskbar-store'
import { useLauncherAppIds, useWindowManager } from '../../../../windowing'
import type { LauncherFlyoutId } from '../../launcher-flyout'
import {
  dockItemVariants,
  LAUNCHER_ITEM_SHELL_CLASS,
  LAUNCHER_MOTION,
  TASKBAR_ITEM_SIZE,
} from '../config'
import { AppsTrigger, DockItem, TaskViewTrigger } from '../items'
import { LauncherProvider } from '../launcher-context'
import { TaskbarLayout, TaskbarPhoneLayout } from './layout'
import { CalendarPanel } from './panels/calendar-panel'
import { QuickSettingsPanel } from './panels/quick-settings-panel'
import { TaskbarWidgetsPanel } from './panels/widgets-panel'
import { TaskbarSearch } from './search'
import { TaskbarSystemArea } from './system-area'
import { TaskbarWidgetsEntry } from './widgets-entry'

interface TaskbarProps {
  closeLauncherFlyout?: () => void
  openLauncherFlyout: LauncherFlyoutId | null
  toggleLauncherFlyout?: (id: LauncherFlyoutId) => void
}

/** The launcher of a Windows desktop: a bar along the whole edge of the screen. */
export function Taskbar({
  closeLauncherFlyout,
  openLauncherFlyout,
  toggleLauncherFlyout,
}: TaskbarProps) {
  const isMobile = useIsMobile()
  const { themeBehavior } = useOs63()
  const behavior = themeBehavior.launcher
  const isOverviewOpen = useWindowManager(state => state.isOverviewOpen)
  const pinnedAppIds = useLauncherAppIds('pinned')
  const registeredApps = useWindowManager(state => state.apps)
  const openAppIds = useLauncherAppIds('floating')
  // A phone's taskbar has no room for a panel of the system, which has a Close button there.
  const floatingAppIds = isMobile
    ? openAppIds.filter(id => !registeredApps.get(id)?.isHelper)
    : openAppIds
  const isStartMenuOpen = openLauncherFlyout === 'start-menu'
  const { showsSearch, showsTaskView, showsWidgets } = useTaskbarSettings()
  const mouseX = useMotionValue(Number.POSITIVE_INFINITY)
  const launcher = useMemo(
    () => ({
      behavior,
      isMobile,
      itemSize: TASKBAR_ITEM_SIZE,
      magnifiedSize: TASKBAR_ITEM_SIZE,
      mouseX,
    }),
    [behavior, isMobile, mouseX]
  )

  const start = toggleLauncherFlyout && (
    <div className={LAUNCHER_ITEM_SHELL_CLASS}>
      <AppsTrigger isActive={isStartMenuOpen} onToggle={() => toggleLauncherFlyout('start-menu')} />
    </div>
  )
  const search = behavior.showSearch && showsSearch && toggleLauncherFlyout && (
    <TaskbarSearch
      isAppsLauncherOpen={isStartMenuOpen}
      onToggleAppsLauncher={() => toggleLauncherFlyout('start-menu')}
    />
  )
  const apps = (
    <>
      {showsTaskView && (
        <div className={LAUNCHER_ITEM_SHELL_CLASS}>
          <TaskViewTrigger />
        </div>
      )}
      <div className="flex min-h-0 shrink-0 items-center gap-2" data-slot="os-launcher-apps">
        {pinnedAppIds.map(appId => (
          <div className={LAUNCHER_ITEM_SHELL_CLASS} key={appId}>
            <DockItem appId={appId} />
          </div>
        ))}
        <AnimatePresence>
          {pinnedAppIds.length > 0 && floatingAppIds.length > 0 && (
            <motion.div
              animate={{ opacity: 1 }}
              aria-hidden="true"
              className="bg-border/50 h-[var(--os-launcher-item-size)] w-px shrink-0 self-center"
              exit={{ opacity: 0 }}
              initial={{ opacity: 0 }}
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
              variants={dockItemVariants}
            >
              <DockItem appId={appId} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {!isMobile && <AgentStatusItem place="taskbar" />}
    </>
  )
  const widgetsEntry = showsWidgets && (
    <TaskbarWidgetsEntry
      isOpen={openLauncherFlyout === 'widgets'}
      onToggle={() => toggleLauncherFlyout?.('widgets')}
    />
  )
  const systemArea = behavior.showSystemTray && (
    <TaskbarSystemArea
      hasClock={!isMobile}
      isCalendarOpen={openLauncherFlyout === 'calendar'}
      isQuickSettingsOpen={openLauncherFlyout === 'quick-settings'}
      onToggleCalendar={() => toggleLauncherFlyout?.('calendar')}
      onToggleQuickSettings={() => toggleLauncherFlyout?.('quick-settings')}
    />
  )

  return (
    <LauncherProvider value={launcher}>
      <div
        className="pointer-events-none relative flex w-full min-w-0 items-end justify-center"
        data-dock-presence={themeBehavior.dockPresence}
        data-launcher-placement={behavior.placement}
        data-launcher-variant={behavior.variant}
        data-overview-open={isOverviewOpen ? '' : undefined}
        data-slot="os-launcher-container"
      >
        <div
          className={cn(
            'border-border/50 bg-popover/85 shadow-elevation-2 duration-fast ease-overlay pointer-events-auto box-border flex min-h-0 w-full max-w-none min-w-0 items-center gap-2 overflow-hidden rounded-none border-x-0 border-t border-b-0 p-2 backdrop-blur-2xl backdrop-saturate-150 transition-[background,border-color,box-shadow,filter] motion-reduce:transition-none',
            isOverviewOpen && 'border-primary/25 bg-popover/90 saturate-90'
          )}
          data-launcher-icon-presentation={behavior.iconPresentation}
          data-launcher-variant={behavior.variant}
          data-slot="os-launcher"
          role="toolbar"
        >
          {isMobile ? (
            <TaskbarPhoneLayout apps={apps} start={start} tray={systemArea} />
          ) : (
            <TaskbarLayout
              center={
                <>
                  {start}
                  {search}
                  {apps}
                </>
              }
              left={widgetsEntry}
              right={systemArea}
            />
          )}
        </div>

        <TaskbarWidgetsPanel
          onClose={() => closeLauncherFlyout?.()}
          open={openLauncherFlyout === 'widgets'}
        />
        <QuickSettingsPanel
          onClose={() => closeLauncherFlyout?.()}
          open={openLauncherFlyout === 'quick-settings'}
        />
        <CalendarPanel
          onClose={() => closeLauncherFlyout?.()}
          open={openLauncherFlyout === 'calendar'}
        />
      </div>
    </LauncherProvider>
  )
}
