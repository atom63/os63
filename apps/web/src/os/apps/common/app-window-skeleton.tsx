import { useIsNarrowWindow } from '@/os/apps/common/use-is-narrow-window'
import { WindowChrome } from '@atom63/os63/windowing/components'
import { SIDEBAR_OVERLAY_BREAKPOINT } from '@atom63/os63/windowing/constants'
import { LoadingRegion, Skeleton, Toolbar, ToolbarButton, ToolbarGroup } from '@atom63/ui-react'
import { useRef } from 'react'

interface AppWindowSkeletonProps {
  hasSidebar: boolean
  /** A bar with tools is taller. */
  hasTools: boolean
  /** How wide the window must be to have room for the column. */
  sidebarFrom?: number
}

/** An app that is on its way, with the bar and the column its window will have. */
export function AppWindowSkeleton({
  hasSidebar,
  hasTools,
  sidebarFrom = SIDEBAR_OVERLAY_BREAKPOINT,
}: AppWindowSkeletonProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const isNarrow = useIsNarrowWindow(containerRef, sidebarFrom)
  return (
    <div aria-busy="true" className="h-full" data-slot="app-window-skeleton" ref={containerRef}>
      <WindowChrome
        isSidebarOpen={isNarrow !== true}
        sidebar={
          hasSidebar && (
            <LoadingRegion
              className="gap-group p-inset flex flex-col"
              fallback={['w-3/4', 'w-1/2', 'w-2/3', 'w-3/5'].map(width => (
                <Skeleton className={width} key={width} shape="line" />
              ))}
              loading
            />
          )
        }
        tools={
          hasTools && (
            <Toolbar aria-hidden className="invisible">
              <ToolbarGroup>
                <ToolbarButton disabled size="icon" />
              </ToolbarGroup>
            </Toolbar>
          )
        }
      />
    </div>
  )
}
