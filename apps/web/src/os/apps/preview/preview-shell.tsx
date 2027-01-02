import { closeWindowCommand, zoomCommands } from '@/os/apps/common'
import { useIsNarrowWindow } from '@/os/apps/common/use-is-narrow-window'
import { Icons } from '@atom63/icons/icons'
import { cn } from '@atom63/os63/windowing'
import {
  ToolbarSidebarButton,
  useWindowKeydown,
  useWindowMenu,
  WindowChrome,
  WindowScrollArea,
  WindowSidebar,
} from '@atom63/os63/windowing/components'
import { SIDEBAR_OVERLAY_BREAKPOINT } from '@atom63/os63/windowing/constants'
import { Skeleton, Toolbar, ToolbarButton, ToolbarGroup } from '@atom63/ui-react'
import { type ReactNode, type RefObject, useEffect, useRef, useState } from 'react'
import { useFileSizedWindow } from './use-file-sized-window'
import { useZoom } from './use-zoom'

export const THUMBNAIL_WIDTH = 120

/** How far an arrow key moves a file that is wider than the window. */
const PAN_STEP = 40

interface PreviewShellProps {
  /** The file at a scale. */
  children: (scale: number) => ReactNode
  /** How many pictures or pages there are. */
  count: number
  /** What is on show: another one starts at the size that fits. */
  fileId: string
  index: number
  /** What one of them is called. */
  noun: 'Page' | 'Picture'
  onGo: (index: number) => void
  onScroll?: () => void
  renderThumbnail: (index: number) => ReactNode
  /** The file's size at 100%, or null until it is known. */
  size: { height: number; width: number } | null
  title: string
  viewportRef: RefObject<HTMLDivElement | null>
  windowId: string
}

/** The window around a picture or a PDF: its tools and menus, the thumbnails, and the zoom. */
export function PreviewShell({
  children,
  count,
  fileId,
  index,
  noun,
  onGo,
  onScroll,
  renderThumbnail,
  size,
  title,
  viewportRef,
  windowId,
}: PreviewShellProps) {
  const isPicture = noun === 'Picture'
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const isOverlay = useIsNarrowWindow(containerRef, SIDEBAR_OVERLAY_BREAKPOINT) === true
  const hasSidebar = count > 1
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)
  const [isOverlayOpen, setIsOverlayOpen] = useState(false)
  const isSidebarVisible = isOverlay ? isOverlayOpen : isSidebarOpen
  const toggleSidebar = () =>
    isOverlay ? setIsOverlayOpen(!isOverlayOpen) : setIsSidebarOpen(!isSidebarOpen)

  useFileSizedWindow(windowId, viewportRef, size, { hasSidebar, isWhole: isPicture })
  const zoom = useZoom({
    contentRef,
    fit: isPicture ? 'all' : 'width',
    id: fileId,
    size,
    viewportRef,
  })

  const hasPrevious = index > 0
  const hasNext = index < count - 1
  // The plain keys. With a modifier they are the View menu's.
  useWindowKeydown(event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const sideways = { ArrowLeft: -PAN_STEP, ArrowRight: PAN_STEP }[event.key]
    if (sideways && zoom.isWider) viewportRef.current?.scrollBy(sideways, 0)
    else if (event.key === '+' || event.key === '=') zoom.zoomIn()
    else if (event.key === '-') zoom.zoomOut()
    else return
    event.preventDefault()
  })
  useWindowMenu(windowId, [
    { id: 'file', label: 'File', items: [closeWindowCommand(windowId)] },
    {
      id: 'view',
      label: 'View',
      items: [
        ...zoomCommands({
          canZoomIn: zoom.canZoomIn,
          canZoomOut: zoom.canZoomOut,
          fitLabel: isPicture ? 'Zoom to Fit' : 'Fit to Width',
          isFit: zoom.isFit,
          onActualSize: zoom.showActualSize,
          onFit: zoom.showFit,
          onZoomIn: zoom.zoomIn,
          onZoomOut: zoom.zoomOut,
        }),
        'separator',
        {
          checked: hasSidebar && isSidebarVisible,
          disabled: !hasSidebar,
          id: 'thumbnails',
          label: 'Thumbnails',
          run: toggleSidebar,
        },
      ],
    },
    {
      id: 'go',
      label: 'Go',
      items: [
        {
          id: 'previous',
          label: `Previous ${noun}`,
          keys: zoom.isWider ? undefined : 'ArrowLeft',
          disabled: !hasPrevious,
          run: () => onGo(index - 1),
        },
        {
          id: 'next',
          label: `Next ${noun}`,
          keys: zoom.isWider ? undefined : 'ArrowRight',
          disabled: !hasNext,
          run: () => onGo(index + 1),
        },
      ],
    },
  ])

  const sidebar = hasSidebar ? (
    <Thumbnails
      count={count}
      index={index}
      noun={noun}
      onGo={next => {
        onGo(next)
        setIsOverlayOpen(false)
      }}
      renderThumbnail={renderThumbnail}
    />
  ) : undefined
  const place = hasSidebar ? `${noun} ${index + 1} of ${count}` : undefined

  return (
    <div
      className="relative flex h-full overflow-hidden"
      data-slot="preview-app"
      ref={containerRef}
    >
      <WindowChrome
        isSidebarOpen={isSidebarVisible && !isOverlay}
        sidebar={sidebar}
        sidebarTool={
          hasSidebar && (
            <ToolbarSidebarButton isVisible={isSidebarVisible} onToggle={toggleSidebar} />
          )
        }
        title={title}
        tools={
          <Toolbar aria-label="View">
            <ToolbarGroup aria-label="Zoom">
              <ToolbarButton
                aria-label="Zoom out"
                disabled={!zoom.canZoomOut}
                onClick={zoom.zoomOut}
                size="icon"
              >
                <Icons.zoomOut aria-hidden />
              </ToolbarButton>
              <ToolbarButton
                aria-label={
                  size
                    ? `${Math.round(zoom.scale * 100)}%, ${zoom.isFit ? 'show actual size' : 'fit in the window'}`
                    : 'Zoom'
                }
                className="min-w-12 px-1 tabular-nums in-data-window-phone:min-w-9 in-data-window-phone:px-0"
                disabled={!size}
                onClick={zoom.isFit ? zoom.showActualSize : zoom.showFit}
              >
                {/* As large as the title beside it on a phone, where a button's own text is larger. */}
                <span className="text-sm">
                  {size ? (
                    `${Math.round(zoom.scale * 100)}%`
                  ) : (
                    <Skeleton className="w-8" shape="line" />
                  )}
                </span>
              </ToolbarButton>
              <ToolbarButton
                aria-label="Zoom in"
                disabled={!zoom.canZoomIn}
                onClick={zoom.zoomIn}
                size="icon"
              >
                <Icons.zoomIn aria-hidden />
              </ToolbarButton>
            </ToolbarGroup>
          </Toolbar>
        }
      />

      {hasSidebar && isOverlay && (
        <WindowSidebar
          isOverlay
          isVisible={isOverlayOpen}
          onClose={() => setIsOverlayOpen(false)}
          width={208}
        >
          {sidebar}
        </WindowSidebar>
      )}

      {/* No ground of its own: the page area and the title bar are one surface, as on a Mac. */}
      <div className="flex min-w-0 flex-1">
        <WindowScrollArea
          aria-label={place ? `${title}, ${place}` : title}
          className="min-w-0"
          role="group"
          scrollFade={false}
          scrollbarGutter={false}
          viewportClassName="@container-size touch-pan-x touch-pan-y"
          viewportRef={viewportRef}
          viewportProps={{ onScroll }}
        >
          {/* eslint-disable-next-line atom63/no-raw-value -- the height of the viewport, not a size of ours */}
          <div className="flex min-h-[100cqh] w-max min-w-full">
            <div
              className="m-auto"
              onDoubleClick={event => {
                // In a PDF it selects a word.
                if (isPicture) zoom.toggleFit({ x: event.clientX, y: event.clientY })
              }}
              ref={contentRef}
            >
              {children(zoom.scale)}
            </div>
          </div>
        </WindowScrollArea>
      </div>
    </div>
  )
}

interface ThumbnailsProps {
  count: number
  index: number
  noun: string
  onGo: (index: number) => void
  renderThumbnail: (index: number) => ReactNode
}

function Thumbnails({ count, index, noun, onGo, renderThumbnail }: ThumbnailsProps) {
  const currentRef = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'nearest' })
  }, [index])

  return (
    <nav aria-label="Thumbnails" className="flex h-full flex-col">
      <WindowScrollArea orientation="vertical" scrollbarGutter={false}>
        <div className="gap-item p-inset flex flex-col">
          {Array.from({ length: count }, (_, position) => (
            // eslint-disable-next-line atom63/no-raw-control -- a picture to press; a Button is made for a label
            <button
              aria-current={position === index ? 'true' : undefined}
              aria-label={`${noun} ${position + 1}`}
              className={cn(
                'focus-visible:outline-ring gap-tight flex shrink-0 flex-col items-center rounded-md p-2 text-xs focus-visible:outline-2 focus-visible:outline-solid',
                position === index && 'bg-primary/10 font-medium text-(--a63-text-accent)'
              )}
              key={position}
              onClick={() => onGo(position)}
              ref={position === index ? currentRef : undefined}
              type="button"
            >
              {renderThumbnail(position)}
              <span>{position + 1}</span>
            </button>
          ))}
        </div>
      </WindowScrollArea>
    </nav>
  )
}
