import { WindowBody } from '@atom63/ui-react/desktop'
import { memo, type ReactNode, useEffect, useMemo, useRef } from 'react'
import { cn } from '../../core/cn'
import type { WindowState } from '../../core/types'
import { WindowPerformanceContext } from './window-performance-context'

interface WindowContentProps {
  children: React.ReactNode
  isDragging: boolean
  isFocused: boolean
  isInOverview?: boolean
  isResizing: boolean
  windowState: WindowState
}

// Helper: Pause all playing videos
function pauseVideos(container: HTMLDivElement, pausedVideosSet: Set<HTMLVideoElement>): void {
  const videos = container.querySelectorAll('video')
  for (const video of videos) {
    const videoElement = video as HTMLVideoElement
    if (!videoElement.paused) {
      videoElement.pause()
      pausedVideosSet.add(videoElement)
    }
  }
}

// Helper: Resume previously paused videos
function resumeVideos(pausedVideosSet: Set<HTMLVideoElement>): void {
  for (const video of pausedVideosSet) {
    video.play().catch(() => {
      // Ignore autoplay errors (browser policy restrictions)
    })
  }
  pausedVideosSet.clear()
}

// Helper: Hide animated GIFs
function hideGifs(container: HTMLDivElement, hiddenGifsSet: Set<HTMLImageElement>): void {
  const allImages = container.querySelectorAll('img')
  for (const img of allImages) {
    const imgElement = img as HTMLImageElement
    if (
      imgElement.src?.toLowerCase().includes('.gif') ||
      imgElement.srcset?.toLowerCase().includes('.gif')
    ) {
      imgElement.style.visibility = 'hidden'
      hiddenGifsSet.add(imgElement)
    }
  }
}

// Helper: Show previously hidden GIFs
function showGifs(hiddenGifsSet: Set<HTMLImageElement>): void {
  for (const img of hiddenGifsSet) {
    img.style.visibility = 'visible'
  }
  hiddenGifsSet.clear()
}

// Content Isolator - prevents children from re-rendering when focus changes
// This is critical for preventing MDX content (images/videos) from reloading
const ContentIsolator = memo(
  ({ children }: { children: ReactNode }) => {
    return <>{children}</>
  },
  // Only re-render if children reference actually changes
  (prevProps, nextProps) => prevProps.children === nextProps.children
)
ContentIsolator.displayName = 'ContentIsolator'

const WindowContentComponent = ({
  children,
  isDragging,
  isResizing,
  isFocused,
  isInOverview = false,
  windowState,
}: WindowContentProps) => {
  const contentRef = useRef<HTMLDivElement>(null)
  const pausedVideosRef = useRef<Set<HTMLVideoElement>>(new Set())
  const hiddenGifsRef = useRef<Set<HTMLImageElement>>(new Set())
  const isMinimized = windowState === 'minimized'
  const isBackground = !isFocused

  // Provide performance context to all child widgets/components
  // They can use this to pause animations and reduce background work.
  const performanceContext = useMemo(
    () => ({
      isBackground,
      isDragging,
      isResizing,
      isFocused,
      isMinimized,
      shouldPauseAnimations: isDragging || isResizing || isMinimized || isInOverview,
      shouldReduceWork: isDragging || isResizing || isBackground || isMinimized || isInOverview,
    }),
    [isBackground, isDragging, isInOverview, isResizing, isFocused, isMinimized]
  )

  // Pause/resume media and hide GIFs during drag or resize only. Overview keeps
  // media visible so thumbnails render a faithful live preview instead of a blank
  // (hidden GIFs / paused-to-black videos) "no snapshot" tile.
  useEffect(() => {
    if (!contentRef.current) return

    const shouldPause = isDragging || isResizing

    if (shouldPause) {
      pauseVideos(contentRef.current, pausedVideosRef.current)
      hideGifs(contentRef.current, hiddenGifsRef.current)
    } else {
      resumeVideos(pausedVideosRef.current)
      showGifs(hiddenGifsRef.current)
    }
  }, [isDragging, isResizing])

  return (
    <WindowPerformanceContext.Provider value={performanceContext}>
      <WindowBody
        className={cn(
          'relative z-0 flex flex-col overflow-hidden!',
          isFocused
            ? '[background-color:var(--a63-surface-page)] [background-image:var(--a63-overlay-gloss),var(--a63-overlay-texture-image)] [background-blend-mode:normal,var(--a63-overlay-texture-blend)]'
            : '[background-color:color-mix(in_oklch,var(--a63-surface-page)_95%,transparent)] [background-image:var(--a63-overlay-gloss),var(--a63-overlay-texture-image)] [background-blend-mode:normal,var(--a63-overlay-texture-blend)]'
        )}
        data-slot="window-content"
        ref={contentRef}
        style={{
          pointerEvents: isInOverview ? 'none' : 'auto',
          // Hide but keep mounted when minimized - prevents re-renders on restore
          display: isMinimized ? 'none' : undefined,
          // Isolate overview thumbnails from app layout/paint work. Avoid `size`
          // containment here (no `strict`): apps that measure their own content
          // (e.g. the chat's ResizeObserver auto-scroll) can collapse to a blank
          // tile under size containment. layout+paint still isolate the work.
          contain: isInOverview ? 'layout paint' : isMinimized ? 'strict' : 'layout style paint',
        }}
      >
        <ContentIsolator>{children}</ContentIsolator>
        {(isDragging || isResizing) && (
          // Keeps the pointer from the content. A cursor or `pointer-events` set on this element or
          // the frame would reach the content by inheritance, and restyle every element in it.
          <div
            aria-hidden
            className={cn('z-sticky absolute inset-0', isDragging && 'cursor-grabbing')}
            data-slot="window-content-shield"
          />
        )}
      </WindowBody>
    </WindowPerformanceContext.Provider>
  )
}

// Memoize to prevent re-renders when parent updates but props haven't changed
export const WindowContent = memo(WindowContentComponent, (prevProps, nextProps) => {
  // Only re-render if these props actually changed
  return (
    prevProps.isDragging === nextProps.isDragging &&
    prevProps.isResizing === nextProps.isResizing &&
    prevProps.isFocused === nextProps.isFocused &&
    prevProps.isInOverview === nextProps.isInOverview &&
    prevProps.windowState === nextProps.windowState &&
    prevProps.children === nextProps.children
  )
})
