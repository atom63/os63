import {
  ToolbarButtonGroup,
  ToolbarPathInput,
  WindowSidebarToggle,
  WindowToolbar,
} from '@/os/components/window'
import { Icons } from '@atom63/icons/icons'
import { Button } from '@atom63/ui-react'
import type { ViewMode } from './types'

interface FinderToolbarProps {
  canGoBack: boolean
  canGoForward: boolean
  currentPath: string
  isSidebarVisible: boolean
  isInspectorVisible?: boolean
  onGoBack: () => void
  onGoForward: () => void
  onNavigateUp: () => void
  onToggleInspector?: () => void
  onToggleSidebar: () => void
  onViewModeChange: (mode: ViewMode) => void
  viewMode: ViewMode
}

export function FinderToolbar({
  viewMode,
  currentPath,
  isSidebarVisible,
  onViewModeChange,
  onNavigateUp,
  onToggleSidebar,
  onToggleInspector,
  canGoBack,
  canGoForward,
  onGoBack,
  onGoForward,
  isInspectorVisible = false,
}: FinderToolbarProps) {
  // Build display path (replace / with Home)
  const displayPath = currentPath === '/' ? '/Home' : `/Home${currentPath}`

  // Can go up if not at root
  const canGoUp = currentPath !== '/'

  return (
    <WindowToolbar
      left={
        <>
          {/* Sidebar Toggle Button */}
          <ToolbarButtonGroup>
            <WindowSidebarToggle isVisible={isSidebarVisible} onToggle={onToggleSidebar} />
          </ToolbarButtonGroup>

          {/* Navigation Buttons */}
          <ToolbarButtonGroup>
            <Button
              aria-label="Go Back"
              disabled={!canGoBack}
              onClick={onGoBack}
              size="icon-sm"
              title="Go Back"
              type="button"
              tone="muted"
              variant="ghost"
            >
              <Icons.arrowLeftAlt aria-hidden className="size-4" />
            </Button>
            <Button
              aria-label="Go Forward"
              disabled={!canGoForward}
              onClick={onGoForward}
              size="icon-sm"
              title="Go Forward"
              type="button"
              tone="muted"
              variant="ghost"
            >
              <Icons.arrowRightAlt aria-hidden className="size-4" />
            </Button>
            <Button
              aria-label="Go Up One Level"
              disabled={!canGoUp}
              onClick={onNavigateUp}
              size="icon-sm"
              title="Go Up One Level"
              type="button"
              tone="muted"
              variant="ghost"
            >
              <Icons.arrowUp aria-hidden className="size-4" />
            </Button>
          </ToolbarButtonGroup>
        </>
      }
      middle={
        /* macOS-style Path Input Field */
        <ToolbarPathInput value={displayPath} />
      }
      right={
        <>
          {/* View Mode Toggle */}
          <ToolbarButtonGroup>
            <Button
              aria-label="Grid View"
              aria-pressed={viewMode === 'grid'}
              data-pressed={viewMode === 'grid' ? '' : undefined}
              onClick={() => onViewModeChange('grid')}
              size="icon-sm"
              title="Grid View"
              type="button"
              tone="muted"
              variant="ghost"
            >
              <Icons.layoutGrid aria-hidden className="size-4" />
            </Button>
            <Button
              aria-label="List View"
              aria-pressed={viewMode === 'list'}
              data-pressed={viewMode === 'list' ? '' : undefined}
              onClick={() => onViewModeChange('list')}
              size="icon-sm"
              title="List View"
              type="button"
              tone="muted"
              variant="ghost"
            >
              <Icons.layoutList aria-hidden className="size-4" />
            </Button>
          </ToolbarButtonGroup>
          {onToggleInspector ? (
            <ToolbarButtonGroup>
              <Button
                aria-label={isInspectorVisible ? 'Hide Inspector' : 'Show Inspector'}
                aria-pressed={isInspectorVisible}
                onClick={onToggleInspector}
                size="icon-sm"
                title="Show Inspector"
                type="button"
                variant={isInspectorVisible ? 'secondary' : 'ghost'}
              >
                <Icons.info aria-hidden className="size-4" />
              </Button>
            </ToolbarButtonGroup>
          ) : null}
        </>
      }
    />
  )
}
