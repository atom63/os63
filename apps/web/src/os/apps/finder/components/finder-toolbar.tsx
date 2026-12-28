import { ToolbarSidebarButton } from '@atom63/os63/windowing/components'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { Icons } from '@atom63/icons/icons'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
  Toolbar,
  ToolbarButton,
  ToolbarGroup,
} from '@atom63/ui-react'
import type { ViewMode } from './types'

interface FinderNavigationProps {
  canGoBack: boolean
  canGoForward: boolean
  canGoUp: boolean
  /** A narrow window keeps Forward in the Go menu, so the folder's name has room. */
  isNarrow: boolean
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
  isNarrow,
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
        {!isNarrow && (
          <ToolbarButton
            aria-label="Forward"
            disabled={!canGoForward}
            onClick={onGoForward}
            size="icon"
          >
            <Icons.chevronRight aria-hidden />
          </ToolbarButton>
        )}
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

const VIEWS = [
  { Icon: Icons.layoutGrid, label: 'Icons', mode: 'grid' },
  { Icon: Icons.layoutList, label: 'List', mode: 'list' },
  { Icon: Icons.columns3, label: 'Columns', mode: 'columns' },
] as const satisfies readonly { Icon: unknown; label: string; mode: ViewMode }[]

interface FinderViewToolsProps {
  /**
   * A narrow window has one button for the views, and one that shows the search field. The View menu
   * shows the preview, which covers the files there, so its button is back to close it.
   */
  isNarrow: boolean
  isPreviewVisible: boolean
  isSearching: boolean
  onTogglePreview: () => void
  onToggleSearch: () => void
  onViewModeChange: (mode: ViewMode) => void
  /** The search field, for a window with room for it. */
  searchField: React.ReactNode
  viewMode: ViewMode
}

/** The tools at the end of the bar: how the files are drawn, a preview of one, and the search. */
export function FinderViewTools({
  isNarrow,
  isPreviewVisible,
  isSearching,
  onTogglePreview,
  onToggleSearch,
  onViewModeChange,
  searchField,
  viewMode,
}: FinderViewToolsProps) {
  const { Icon: CurrentIcon } = VIEWS.find(({ mode }) => mode === viewMode) ?? VIEWS[0]
  return (
    <>
      <Toolbar aria-label="View">
        <ToolbarGroup aria-label="View as">
          {isNarrow ? (
            <DropdownMenu>
              <DropdownMenuTrigger render={<ToolbarButton aria-label="View as" size="icon" />}>
                <CurrentIcon aria-hidden />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuRadioGroup
                  onValueChange={mode => onViewModeChange(mode as ViewMode)}
                  value={viewMode}
                >
                  {VIEWS.map(({ Icon, label, mode }) => (
                    <DropdownMenuRadioItem closeOnClick key={mode} value={mode}>
                      <Icon aria-hidden />
                      as {label}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            VIEWS.map(({ Icon, label, mode }) => (
              <ToolbarButton
                aria-label={label}
                key={mode}
                onClick={() => onViewModeChange(mode)}
                pressed={viewMode === mode}
                size="icon"
              >
                <Icon aria-hidden />
              </ToolbarButton>
            ))
          )}
        </ToolbarGroup>
        <ToolbarGroup aria-label="Details">
          {isNarrow && !isPreviewVisible ? (
            <ToolbarButton
              aria-label="Search"
              onClick={onToggleSearch}
              pressed={isSearching}
              size="icon"
            >
              <Icons.search aria-hidden />
            </ToolbarButton>
          ) : (
            <ToolbarButton
              aria-label="Preview"
              onClick={onTogglePreview}
              pressed={isPreviewVisible}
              size="icon"
            >
              <Icons.info aria-hidden />
            </ToolbarButton>
          )}
        </ToolbarGroup>
      </Toolbar>
      {!isNarrow && searchField}
    </>
  )
}
