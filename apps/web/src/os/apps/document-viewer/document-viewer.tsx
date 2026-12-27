import { cn } from '@/lib/utils'
import { closeWindowCommand, zoomCommands } from '@/os/apps/common'
import { Button } from '@atom63/ui-react'
import { useWindowKeydown, useWindowMenu } from '@atom63/os63/windowing/components'
import type { AppProps } from '@/os/types'
import { useGesture } from '@use-gesture/react'
import { FileText, Maximize2, Minus, Plus } from 'lucide-react'
import { memo, useCallback, useEffect, useRef, useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'

// Configure PDF.js worker from CDN
pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`

interface DocumentViewerProps extends AppProps {
  /** URL to the document (PDF) */
  src?: string
  /** Optional title for the document */
  title?: string
}

const SCALE_STEP = 0.25
const MIN_SCALE = 0.5
const MAX_SCALE = 3
const DEFAULT_PDF_WIDTH = 612 // Standard US Letter width in PDF points

export const DocumentViewer = memo(function DocumentViewerComponent({
  src,
  title: _title,
  windowId,
}: DocumentViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [numPages, setNumPages] = useState(0)
  const [scale, setScale] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)
  const [pdfPageWidth, setPdfPageWidth] = useState(DEFAULT_PDF_WIDTH)
  const [containerWidth, setContainerWidth] = useState(0)
  const [isFitToWidth, setIsFitToWidth] = useState(false)

  // Calculate fit-to-width scale (100% of container width)
  const fitWidthScale = containerWidth > 0 ? Math.min(containerWidth / pdfPageWidth, MAX_SCALE) : 1

  // Measure container width on mount and resize
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const updateWidth = () => {
      setContainerWidth(container.clientWidth)
    }

    updateWidth()

    const resizeObserver = new ResizeObserver(updateWidth)
    resizeObserver.observe(container)

    return () => resizeObserver.disconnect()
  }, [])

  // Auto-fit on mobile (narrow screens) when PDF loads
  useEffect(() => {
    if (!isLoading && containerWidth > 0 && containerWidth < 768) {
      setIsFitToWidth(true)
      setScale(fitWidthScale)
    }
  }, [isLoading, containerWidth, fitWidthScale])

  // Update scale when fit-to-width is enabled and container resizes
  useEffect(() => {
    if (isFitToWidth && containerWidth > 0) {
      setScale(fitWidthScale)
    }
  }, [isFitToWidth, fitWidthScale, containerWidth])

  const onDocumentLoadSuccess = useCallback(({ numPages: pageCount }: { numPages: number }) => {
    setNumPages(pageCount)
    setIsLoading(false)
  }, [])

  // Get page dimensions from first page
  const onPageLoadSuccess = useCallback(
    (page: { width: number; height: number }) => {
      if (pdfPageWidth === DEFAULT_PDF_WIDTH && page.width > 0) {
        setPdfPageWidth(page.width)
      }
    },
    [pdfPageWidth]
  )

  const onDocumentLoadError = useCallback((_error: Error) => {
    setHasError(true)
    setIsLoading(false)
  }, [])

  const handleZoomIn = useCallback(() => {
    setIsFitToWidth(false)
    setScale(prev => Math.min(prev + SCALE_STEP, MAX_SCALE))
  }, [])

  const handleZoomOut = useCallback(() => {
    setIsFitToWidth(false)
    setScale(prev => Math.max(prev - SCALE_STEP, MIN_SCALE))
  }, [])

  const handleFitToWidth = useCallback(() => {
    setIsFitToWidth(true)
    setScale(fitWidthScale)
  }, [fitWidthScale])

  const handleActualSize = useCallback(() => {
    setIsFitToWidth(false)
    setScale(1)
  }, [])

  // Toggle between fit-to-width and zoomed view (for double-tap)
  const handleToggleZoom = useCallback(() => {
    if (isFitToWidth || scale <= fitWidthScale) {
      // Zoom in to 150% or max
      setIsFitToWidth(false)
      setScale(Math.min(1.5, MAX_SCALE))
    } else {
      // Fit to width
      setIsFitToWidth(true)
      setScale(fitWidthScale)
    }
  }, [isFitToWidth, scale, fitWidthScale])

  // Gesture handling: pinch-to-zoom, Ctrl+wheel zoom, double-tap
  useGesture(
    {
      onPinch: ({ offset: [s] }) => {
        setIsFitToWidth(false)
        setScale(Math.max(MIN_SCALE, Math.min(s, MAX_SCALE)))
      },
      onWheel: ({ event, ctrlKey }) => {
        if (ctrlKey) {
          event.preventDefault()
          const delta = event.deltaY > 0 ? -SCALE_STEP : SCALE_STEP
          setIsFitToWidth(false)
          setScale(prev => Math.max(MIN_SCALE, Math.min(prev + delta, MAX_SCALE)))
        }
      },
      onDoubleClick: () => {
        handleToggleZoom()
      },
    },
    {
      target: containerRef,
      pinch: {
        scaleBounds: { min: MIN_SCALE, max: MAX_SCALE },
        from: () => [scale, 0],
      },
      wheel: {
        eventOptions: { passive: false },
      },
    }
  )

  // The plain keys. The View menu answers the ones with Ctrl or Command first.
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // With a modifier these are the View menu's commands.
      if (event.ctrlKey || event.metaKey) {
        return
      }
      switch (event.key) {
        case '+':
        case '=':
          event.preventDefault()
          handleZoomIn()
          break
        case '-':
        case '_':
          event.preventDefault()
          handleZoomOut()
          break
        default:
          break
      }
    },
    [handleZoomIn, handleZoomOut]
  )

  useWindowKeydown(handleKeyDown)

  const hasDocument = numPages > 0
  useWindowMenu(windowId, [
    { id: 'file', label: 'File', items: [closeWindowCommand(windowId)] },
    {
      id: 'view',
      label: 'View',
      items: zoomCommands({
        canZoomIn: hasDocument && scale < MAX_SCALE,
        canZoomOut: hasDocument && scale > MIN_SCALE,
        fitLabel: 'Fit to Width',
        isFit: isFitToWidth,
        onActualSize: handleActualSize,
        onFit: handleFitToWidth,
        onZoomIn: handleZoomIn,
        onZoomOut: handleZoomOut,
      }),
    },
  ])

  // No document provided
  if (!src) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="border-border bg-card rounded-sm border p-6 text-center">
          <FileText className="text-muted-foreground mx-auto mb-4 size-12" />
          <p className="text-muted-foreground text-sm">No document to display.</p>
        </div>
      </div>
    )
  }

  // Error state
  if (hasError) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="border-border bg-card rounded-sm border p-6 text-center">
          <FileText className="text-muted-foreground mx-auto mb-4 size-12" />
          <p className="text-muted-foreground text-sm">Failed to load document.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="border-border/50 flex shrink-0 items-center justify-between border-b px-3 py-2">
        <span className="text-muted-foreground text-sm">
          {numPages > 0 ? `${numPages} page${numPages > 1 ? 's' : ''}` : ''}
        </span>
        <div className="flex items-center gap-1">
          <Button
            aria-label="Fit to width"
            aria-pressed={isFitToWidth}
            onClick={handleFitToWidth}
            size="icon-sm"
            tone="muted"
            type="button"
            variant={isFitToWidth ? 'secondary' : 'ghost'}
          >
            <Maximize2 />
          </Button>
          <div className="bg-border mx-1 h-4 w-px" />
          <Button
            aria-label="Zoom out"
            disabled={scale <= MIN_SCALE}
            onClick={handleZoomOut}
            size="icon-sm"
            tone="muted"
            type="button"
            variant="ghost"
          >
            <Minus />
          </Button>
          <span className="text-muted-foreground w-12 text-center text-sm">
            {Math.round(scale * 100)}%
          </span>
          <Button
            aria-label="Zoom in"
            disabled={scale >= MAX_SCALE}
            onClick={handleZoomIn}
            size="icon-sm"
            tone="muted"
            type="button"
            variant="ghost"
          >
            <Plus />
          </Button>
        </div>
      </div>

      {/* PDF Container */}
      <div
        className="bg-muted/50 relative min-h-0 flex-1 touch-pan-y overflow-auto"
        ref={containerRef}
      >
        {/* Loading state */}
        {isLoading && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-(--a63-surface-page)">
            <div className="flex flex-col items-center gap-3">
              <div className="border-muted-foreground/20 border-t-muted-foreground size-8 animate-spin rounded-full border-2" />
              <p className="text-muted-foreground text-sm">Loading document...</p>
            </div>
          </div>
        )}

        <Document
          className={cn(
            'flex flex-col items-center gap-4',
            isFitToWidth ? 'py-4' : 'p-4',
            isLoading && 'invisible'
          )}
          file={src}
          loading={null}
          onLoadError={onDocumentLoadError}
          onLoadSuccess={onDocumentLoadSuccess}
        >
          {Array.from({ length: numPages }, (_, i) => i + 1).map(pageNumber => (
            <Page
              className="shadow-elevation-3"
              key={`page_${pageNumber}`}
              loading={
                <div
                  className="bg-card flex items-center justify-center"
                  style={{
                    width: isFitToWidth ? containerWidth : pdfPageWidth * scale,
                    height: (isFitToWidth ? containerWidth : pdfPageWidth * scale) * 1.294,
                  }}
                >
                  <div className="border-muted-foreground/20 border-t-muted-foreground size-6 animate-spin rounded-full border-2" />
                </div>
              }
              onLoadSuccess={pageNumber === 1 ? onPageLoadSuccess : undefined}
              pageNumber={pageNumber}
              renderAnnotationLayer
              renderTextLayer
              {...(isFitToWidth ? { width: containerWidth } : { scale })}
            />
          ))}
        </Document>
      </div>
    </div>
  )
})
