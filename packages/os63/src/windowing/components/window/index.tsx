import { AnimatePresence } from 'motion/react'

// Hooks

export { useWindowKeyboard } from './hooks/use-window-keyboard'
export { useWindowHasKeyboard, useWindowKeydown } from './hooks/use-window-keydown'
export { useWindowMenu } from './hooks/use-window-menu'
export { useWindowOverviewLayout } from './hooks/use-window-overview-layout'
export { useWindowScroll } from './hooks/use-window-scroll'
export { getWindowDrawerScope, useWindowDrawerStore } from './stores/window-drawer-store'
// State
export { useWindowManager } from './stores/window-manager'
export {
  type AppWindowRow,
  useAppWindowRows,
  useFocusedWindowId,
  useFocusedWindowMenus,
  useLauncherAppIds,
  useLauncherAppState,
  useMinimizedWindowIds,
  useOverviewWindows,
  useRecentApps,
  useRecentDocuments,
  useVisibleWindows,
} from './stores/window-manager-selectors'

export { DEFAULT_SIDEBAR_WIDTH, useWindowUIStore } from './stores/window-ui-store'
// Primitives
export { WindowBanner } from './window-banner'

// Core
export { GenieLayer } from './genie-layer'
export { FocusedWindowShortcuts } from './focused-window-shortcuts'
export { WindowAlertDialog } from './window-alert-dialog'
export { useWindowSurface, WindowChrome } from './window-chrome'
export { WindowContent } from './window-content'
export {
  WindowDialog,
  WindowDialogBackdrop,
  WindowDialogContent,
  WindowDialogDescription,
  WindowDialogFooter,
  WindowDialogHeader,
  WindowDialogPanel,
  WindowDialogTitle,
  WindowDialogViewport,
} from './window-dialog'
export { WindowDrawer, WindowDrawerContent, WindowDrawerFooter } from './window-drawer'
export { WindowFrame } from './window-frame'
export { WindowFrameContainer } from './window-frame-container'
export { WindowLoading } from './window-loading'
export { WindowOverview } from './window-overview'
// Context
export { useWindowPerformance } from './window-performance-context'
// Chrome

export { WindowScrollArea } from './window-scroll-area'
export { WindowSidebar } from './window-sidebar'
// Sidebar
export { SidebarCheckboxItem, SidebarItem, SidebarSection } from './window-sidebar-items'
export { ToolbarSidebarButton, WindowSidebarToggle } from './window-sidebar-toggle'

export { WindowStatusBar } from './window-status-bar'
export { WindowSwitcher } from './window-switcher'
export { WindowTitleBar } from './window-title-bar'
export { ToolbarButtonGroup, WindowToolbar } from './window-toolbar'
// Toolbar
export { ToolbarPathInput, ToolbarSearchInput } from './window-toolbar-inputs'

import { OVERVIEW_Z_INDEX } from '../../core/overview-stack'

interface WindowsContainerProps {
  children: React.ReactNode
  isOverviewOpen?: boolean
}

export function WindowsContainer({ children, isOverviewOpen = false }: WindowsContainerProps) {
  return (
    <div
      className="pointer-events-none absolute inset-0"
      style={{ zIndex: isOverviewOpen ? OVERVIEW_Z_INDEX.windowBase : 'var(--z-layer-header)' }}
    >
      <div className="pointer-events-none relative h-full w-full">
        <AnimatePresence>{children}</AnimatePresence>
      </div>
    </div>
  )
}
