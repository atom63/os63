import { Icons } from '@/lib/icons'
import { cn } from '@/lib/utils'
import { closeWindowCommand, zoomCommands } from '@/os/apps/common'
import { useWindowManager, useWindowMenu } from '@atom63/os63/windowing/components'
import type { AppProps } from '@/os/types'
import { Button, Slider, useShortcut } from '@atom63/ui-react'
import { Image as ImageIcon } from 'lucide-react'
import { memo, useCallback, useEffect, useRef, useState } from 'react'

interface PictureViewerProps extends AppProps {
  /** Array of image URLs or image objects */
  images?: (string | PictureViewerImage)[]
  /** Initial image index to display */
  initialIndex?: number
  /** Optional title for the gallery */
  title?: string
}

export interface PictureViewerImage {
  alt?: string
  height?: number
  src: string
  width?: number
}

/** Normalize image input to the viewer's image object format. */
function normalizeImages(images: (string | PictureViewerImage)[]): PictureViewerImage[] {
  return images.map((img, index) => {
    if (typeof img === 'string') {
      const filename = img.split('/').pop() || `Image ${index + 1}`
      return { src: img, alt: filename }
    }
    return { ...img, alt: img.alt || `Image ${index + 1}` }
  })
}

// Zoom constants
const MIN_ZOOM = 0.1
const MAX_ZOOM = 5
const ZOOM_STEP = 0.1
const WHEEL_ZOOM_SPEED = 0.002

interface ImageViewerProps {
  currentIndex?: number
  hasNext?: boolean
  hasPrev?: boolean
  image: PictureViewerImage
  onNext?: () => void
  onPrev?: () => void
  totalImages?: number
  windowId: string
}

const ImageViewer = memo(function ImageViewerComponent({
  image,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  currentIndex = 0,
  totalImages = 1,
  windowId,
}: ImageViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)

  // Zoom and pan state
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [fitZoom, setFitZoom] = useState(1)
  const [naturalSize, setNaturalSize] = useState({ width: 0, height: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const [isImageLoaded, setIsImageLoaded] = useState(false)

  // Drag state refs (to avoid re-renders during drag)
  const dragStartRef = useRef({ x: 0, y: 0 })
  const panStartRef = useRef({ x: 0, y: 0 })

  // Track if initial fit zoom has been applied (to avoid resetting on focus changes)
  const hasAppliedInitialZoomRef = useRef(false)

  // Calculate fit zoom when image loads or container resizes
  const calculateFitZoom = useCallback(() => {
    if (!(containerRef.current && naturalSize.width && naturalSize.height)) return 1

    const container = containerRef.current
    const containerWidth = container.clientWidth - 48 // padding
    const containerHeight = container.clientHeight - 48

    const scaleX = containerWidth / naturalSize.width
    const scaleY = containerHeight / naturalSize.height

    // Fit to window (scale up or down as needed)
    return Math.min(scaleX, scaleY)
  }, [naturalSize])

  // Handle image load via ref to avoid onLoad on non-interactive img element
  const handleImageLoad = useCallback(() => {
    if (imageRef.current) {
      setNaturalSize({
        width: imageRef.current.naturalWidth,
        height: imageRef.current.naturalHeight,
      })
      setIsImageLoaded(true)
    }
  }, [])

  // Attach load listener via ref instead of JSX onLoad
  // Re-runs when image.src changes to re-attach listener for new image
  useEffect(() => {
    const img = imageRef.current
    if (!(img && image.src)) return
    img.addEventListener('load', handleImageLoad)
    // Handle case where image is already cached/loaded
    if (img.complete && img.src === image.src) {
      handleImageLoad()
    }
    return () => img.removeEventListener('load', handleImageLoad)
  }, [handleImageLoad, image.src])

  // Update fit zoom when natural size changes (only on initial load)
  useEffect(() => {
    if (isImageLoaded && !hasAppliedInitialZoomRef.current) {
      const newFitZoom = calculateFitZoom()
      setFitZoom(newFitZoom)
      setZoom(newFitZoom)
      setPan({ x: 0, y: 0 })
      hasAppliedInitialZoomRef.current = true
    } else if (isImageLoaded) {
      // Just update fitZoom for resize, don't change current zoom
      const newFitZoom = calculateFitZoom()
      setFitZoom(newFitZoom)
    }
  }, [isImageLoaded, calculateFitZoom])

  // Reset state when image changes
  // Intentionally tracking image.src changes only
  useEffect(() => {
    setIsImageLoaded(false)
    hasAppliedInitialZoomRef.current = false
  }, [image.src])

  // Handle resize
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const observer = new ResizeObserver(() => {
      if (isImageLoaded) {
        const newFitZoom = calculateFitZoom()
        setFitZoom(newFitZoom)
      }
    })

    observer.observe(container)
    return () => observer.disconnect()
  }, [isImageLoaded, calculateFitZoom])

  // Wheel zoom (centered on cursor)
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault()

      const container = containerRef.current
      if (!container) return

      const rect = container.getBoundingClientRect()
      const cursorX = e.clientX - rect.left - rect.width / 2
      const cursorY = e.clientY - rect.top - rect.height / 2

      const delta = -e.deltaY * WHEEL_ZOOM_SPEED
      const newZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * (1 + delta)))
      const zoomRatio = newZoom / zoom

      // Adjust pan to zoom toward cursor position
      const newPanX = cursorX - (cursorX - pan.x) * zoomRatio
      const newPanY = cursorY - (cursorY - pan.y) * zoomRatio

      setZoom(newZoom)
      setPan({ x: newPanX, y: newPanY })
    },
    [zoom, pan]
  )

  // Double-click to toggle fit/actual size
  const handleDoubleClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault()

      const isAtFit = Math.abs(zoom - fitZoom) < 0.01
      const targetZoom = isAtFit ? 1 : fitZoom

      if (isAtFit && containerRef.current) {
        // Zoom to 100% centered on click position
        const rect = containerRef.current.getBoundingClientRect()
        const cursorX = e.clientX - rect.left - rect.width / 2
        const cursorY = e.clientY - rect.top - rect.height / 2
        const zoomRatio = targetZoom / zoom

        setPan({
          x: cursorX - (cursorX - pan.x) * zoomRatio,
          y: cursorY - (cursorY - pan.y) * zoomRatio,
        })
      } else {
        // Reset to fit
        setPan({ x: 0, y: 0 })
      }

      setZoom(targetZoom)
    },
    [zoom, fitZoom, pan]
  )

  // Drag to pan
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return // Only left click

      setIsDragging(true)
      dragStartRef.current = { x: e.clientX, y: e.clientY }
      panStartRef.current = { x: pan.x, y: pan.y }
    },
    [pan]
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging) return

      const deltaX = e.clientX - dragStartRef.current.x
      const deltaY = e.clientY - dragStartRef.current.y

      setPan({
        x: panStartRef.current.x + deltaX,
        y: panStartRef.current.y + deltaY,
      })
    },
    [isDragging]
  )

  const handleMouseUp = useCallback(() => {
    setIsDragging(false)
  }, [])

  // Toolbar actions
  const handleZoomIn = useCallback(() => {
    setZoom(z => Math.min(MAX_ZOOM, z + ZOOM_STEP))
  }, [])

  const handleZoomOut = useCallback(() => {
    setZoom(z => Math.max(MIN_ZOOM, z - ZOOM_STEP))
  }, [])

  const handleFitToWindow = useCallback(() => {
    setZoom(fitZoom)
    setPan({ x: 0, y: 0 })
  }, [fitZoom])

  const handleActualSize = useCallback(() => {
    setZoom(1)
    setPan({ x: 0, y: 0 })
  }, [])

  const handleSliderChange = useCallback((value: number | readonly number[]) => {
    const newZoom = Array.isArray(value) ? value[0] : value
    setZoom(newZoom)
  }, [])

  const zoomPercent = Math.round(zoom * 100)
  const canZoomIn = zoom < MAX_ZOOM
  const canZoomOut = zoom > MIN_ZOOM

  useWindowMenu(windowId, [
    { id: 'file', label: 'File', items: [closeWindowCommand(windowId)] },
    {
      id: 'view',
      label: 'View',
      items: zoomCommands({
        canZoomIn,
        canZoomOut,
        fitLabel: 'Fit to Window',
        onActualSize: handleActualSize,
        onFit: handleFitToWindow,
        onZoomIn: handleZoomIn,
        onZoomOut: handleZoomOut,
      }),
    },
    {
      id: 'go',
      label: 'Go',
      items: [
        {
          id: 'previous',
          label: 'Previous Image',
          keys: 'ArrowLeft',
          disabled: !hasPrev,
          run: onPrev,
        },
        { id: 'next', label: 'Next Image', keys: 'ArrowRight', disabled: !hasNext, run: onNext },
      ],
    },
  ])
  const fitShortcut = useShortcut('Mod+9')
  const actualSizeShortcut = useShortcut('Mod+0')

  return (
    <div className="flex h-full flex-col">
      {/* Image container */}
      <div
        aria-hidden
        className={cn(
          'relative flex-1 overflow-hidden',
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        )}
        onDoubleClick={handleDoubleClick}
        onMouseDown={handleMouseDown}
        onMouseLeave={handleMouseUp}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        ref={containerRef}
      >
        {/* Checkerboard background for transparency */}
        <div className="absolute inset-0 bg-[linear-gradient(45deg,hsl(var(--muted))_25%,transparent_25%),linear-gradient(-45deg,hsl(var(--muted))_25%,transparent_25%),linear-gradient(45deg,transparent_75%,hsl(var(--muted))_75%),linear-gradient(-45deg,transparent_75%,hsl(var(--muted))_75%)] bg-[length:20px_20px] bg-[position:0_0,0_10px,10px_-10px,-10px_0]" />

        {/* Image */}
        <div
          className="absolute top-1/2 left-1/2 origin-center select-none"
          style={{
            transform: `translate(-50%, -50%) translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            willChange: isDragging ? 'transform' : 'auto',
          }}
        >
          <img
            alt={image.alt}
            className="max-w-none"
            draggable={false}
            height={naturalSize.height || undefined}
            ref={imageRef}
            src={image.src}
            width={naturalSize.width || undefined}
          />
        </div>

        {/* Navigation arrows for multiple images */}
        {totalImages > 1 && (
          <>
            <button
              aria-label="Previous image"
              className={cn(
                'bg-background/80 text-foreground hover:bg-background shadow-elevation-3 absolute top-1/2 left-4 z-10 -translate-y-1/2 rounded-full p-2 backdrop-blur-sm transition-all hover:scale-110',
                !hasPrev && 'pointer-events-none opacity-30'
              )}
              disabled={!hasPrev}
              onClick={onPrev}
              type="button"
            >
              <Icons.arrowLeftAlt aria-hidden className="size-5" />
            </button>
            <button
              aria-label="Next image"
              className={cn(
                'bg-background/80 text-foreground hover:bg-background shadow-elevation-3 absolute top-1/2 right-4 z-10 -translate-y-1/2 rounded-full p-2 backdrop-blur-sm transition-all hover:scale-110',
                !hasNext && 'pointer-events-none opacity-30'
              )}
              disabled={!hasNext}
              onClick={onNext}
              type="button"
            >
              <Icons.arrowRightAlt aria-hidden className="size-5" />
            </button>
          </>
        )}
      </div>

      {/* Toolbar */}
      <div className="border-border bg-background flex shrink-0 items-center justify-between gap-4 border-t px-4 py-2">
        {/* Left: Image counter */}
        <div className="flex min-w-20 items-center gap-2">
          {totalImages > 1 && (
            <span className="text-muted-foreground text-sm">
              {currentIndex + 1} / {totalImages}
            </span>
          )}
        </div>

        {/* Center: Zoom controls */}
        <div className="flex items-center gap-2">
          <Button
            aria-label="Zoom out"
            disabled={!canZoomOut}
            onClick={handleZoomOut}
            size="icon-lg"
            tone="muted"
            variant="ghost"
          >
            <Icons.zoomOut aria-hidden className="size-4" />
          </Button>

          <Slider
            className="w-32 !min-w-32"
            max={MAX_ZOOM}
            min={MIN_ZOOM}
            onValueChange={handleSliderChange}
            step={0.01}
            value={zoom}
          />

          <Button
            aria-label="Zoom in"
            disabled={!canZoomIn}
            onClick={handleZoomIn}
            size="icon-lg"
            tone="muted"
            variant="ghost"
          >
            <Icons.zoomIn aria-hidden className="size-4" />
          </Button>

          <span className="text-muted-foreground min-w-14 text-center text-sm">{zoomPercent}%</span>
        </div>

        {/* Right: Fit controls */}
        <div className="gap-tight flex min-w-20 items-center justify-end">
          <Button
            aria-label="Fit to window"
            onClick={handleFitToWindow}
            size="icon-lg"
            title={`Fit to window (${fitShortcut?.label})`}
            tone="muted"
            variant="ghost"
          >
            <Icons.maximizeSquare aria-hidden className="size-4" />
          </Button>
          <Button
            aria-label="Actual size"
            onClick={handleActualSize}
            size="icon-lg"
            title={`Actual size (${actualSizeShortcut?.label})`}
            tone="muted"
            variant="ghost"
          >
            <Icons.fullscreenSquare aria-hidden className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  )
})

function NoImages({ windowId }: { windowId: string }) {
  const { focusWindow, launchApp } = useWindowManager.getState()
  const showPictures = () => {
    const finder = launchApp('finder', { path: '/Pictures' })
    // The click focuses this window too, so bring Finder forward after it.
    if (finder) requestAnimationFrame(() => focusWindow(finder.id))
  }
  useWindowMenu(windowId, [{ id: 'file', label: 'File', items: [closeWindowCommand(windowId)] }])

  return (
    <div className="flex h-full items-center justify-center">
      <div className="border-border bg-card rounded-sm border p-6 text-center">
        <ImageIcon className="text-muted-foreground mx-auto mb-4 size-12" />
        <p className="text-muted-foreground mb-4 text-sm">No image is open.</p>
        <Button onClick={showPictures} size="sm">
          Show Pictures in Finder
        </Button>
      </div>
    </div>
  )
}

export function PictureViewer({
  images: rawImages,
  initialIndex = 0,
  title: _title,
  windowId,
}: PictureViewerProps) {
  const images = rawImages ? normalizeImages(rawImages) : []
  const [currentIndex, setCurrentIndex] = useState(() =>
    Math.min(Math.max(0, initialIndex), images.length - 1)
  )

  if (images.length === 0) return <NoImages windowId={windowId} />

  const currentImage = images[currentIndex]
  const hasPrev = currentIndex > 0
  const hasNext = currentIndex < images.length - 1

  const handlePrev = () => {
    if (hasPrev) setCurrentIndex(i => i - 1)
  }

  const handleNext = () => {
    if (hasNext) setCurrentIndex(i => i + 1)
  }

  return (
    <div className="flex h-full flex-col">
      {/* Main viewer */}
      <div className="min-h-0 flex-1">
        <ImageViewer
          currentIndex={currentIndex}
          hasNext={hasNext}
          hasPrev={hasPrev}
          image={currentImage}
          onNext={handleNext}
          onPrev={handlePrev}
          totalImages={images.length}
          windowId={windowId}
        />
      </div>

      {/* Thumbnail strip for multiple images */}
      {images.length > 1 && (
        <div className="border-border bg-background shrink-0 border-t p-2">
          <div className="flex gap-2 overflow-x-auto">
            {images.map((image, index) => (
              <button
                className={cn(
                  'relative size-16 shrink-0 overflow-hidden rounded-sm border-2 transition-all',
                  index === currentIndex
                    ? 'border-primary ring-primary/20 ring-2'
                    : 'border-transparent opacity-60 hover:opacity-100'
                )}
                key={image.src}
                onClick={() => setCurrentIndex(index)}
                type="button"
              >
                <img
                  alt={image.alt}
                  className="size-full object-cover"
                  draggable={false}
                  height={64}
                  src={image.src}
                  width={64}
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
