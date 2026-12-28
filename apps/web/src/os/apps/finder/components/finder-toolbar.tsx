import { ToolbarSidebarButton } from '@/os/components/window'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { Icons } from '@atom63/icons/icons'
import { Toolbar, ToolbarButton, ToolbarGroup } from '@atom63/ui-react'
import type { ViewMode } from './types'

interface FinderNavigationProps {
  canGoBack: boolean
  canGoForward: boolean
  canGoUp: boolean
  isSidebarVisible: boolean
  onGoBack: () => void
  onGoForward: () => void
  onNavigateUp: () => void
  onToggleSidebar: () => void
}

/** The tools before the folder's name. */
export function FinderNavigation({
  canGoBack,
  canGoForward,
  canGoUp,
  isSidebarVisible,
  onGoBack,
  onGoForward,
  onNavigateUp,
  onToggleSidebar,
}: FinderNavigationProps) {
  // Windows keeps a button for the folder above; a Mac has it in the Go menu.
  const hasUpButton = usePersonalizationStore(state => state.osSystem === 'windows')
  return (
    <Toolbar aria-label="Navigation">
      <ToolbarGroup aria-label="Sidebar">
        <ToolbarSidebarButton isVisible={isSidebarVisible} onToggle={onToggleSidebar} />
      </ToolbarGroup>
      <ToolbarGroup aria-label="History">
        <ToolbarButton aria-label="Back" disabled={!canGoBack} onClick={onGoBack} size="icon">
          <Icons.chevronLeft aria-hidden />
        </ToolbarButton>
        <ToolbarButton
          aria-label="Forward"
          disabled={!canGoForward}
          onClick={onGoForward}
          size="icon"
        >
          <Icons.chevronRight aria-hidden />
        </ToolbarButton>
        {hasUpButton && (
          <ToolbarButton
            aria-label="Go up one level"
            disabled={!canGoUp}
            onClick={onNavigateUp}
            size="icon"
          >
            <Icons.arrowUp aria-hidden />
          </ToolbarButton>
        )}
      </ToolbarGroup>
    </Toolbar>
  )
}

interface FinderViewToolsProps {
  isInspectorVisible: boolean
  onToggleInspector: () => void
  onViewModeChange: (mode: ViewMode) => void
  viewMode: ViewMode
}

/** The tools at the end of the bar: how the files are drawn, and what is known about one. */
export function FinderViewTools({
  isInspectorVisible,
  onToggleInspector,
  onViewModeChange,
  viewMode,
}: FinderViewToolsProps) {
  return (
    <Toolbar aria-label="View">
      <ToolbarGroup aria-label="View as">
        <ToolbarButton
          aria-label="Icons"
          onClick={() => onViewModeChange('grid')}
          pressed={viewMode === 'grid'}
          size="icon"
        >
          <Icons.layoutGrid aria-hidden />
        </ToolbarButton>
        <ToolbarButton
          aria-label="List"
          onClick={() => onViewModeChange('list')}
          pressed={viewMode === 'list'}
          size="icon"
        >
          <Icons.layoutList aria-hidden />
        </ToolbarButton>
      </ToolbarGroup>
      <ToolbarGroup aria-label="Details">
        <ToolbarButton
          aria-label="Inspector"
          onClick={onToggleInspector}
          pressed={isInspectorVisible}
          size="icon"
        >
          <Icons.info aria-hidden />
        </ToolbarButton>
      </ToolbarGroup>
    </Toolbar>
  )
}
