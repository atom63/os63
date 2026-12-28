import { cn } from '@atom63/os63/windowing'
import type { PDFPageProxy } from 'pdfjs-dist'
import { useEffect, useRef } from 'react'

/** Phones refuse a larger canvas, and memory goes fast: a pixel takes four bytes. */
const MAX_PIXELS = 12_000_000

/** Draws a page on a canvas at a size in CSS pixels. What was there stays until the new picture is ready. */
async function drawPage(
  page: PDFPageProxy,
  canvas: HTMLCanvasElement,
  scale: number,
  signal: AbortSignal
): Promise<void> {
  const base = page.getViewport({ scale })
  const density = Math.min(
    Math.max(window.devicePixelRatio, 1),
    Math.sqrt(MAX_PIXELS / (base.width * base.height))
  )
  const viewport = page.getViewport({ scale: scale * density })
  const next = document.createElement('canvas')
  next.width = Math.round(viewport.width)
  next.height = Math.round(viewport.height)
  const task = page.render({ canvas: next, viewport })
  const cancel = () => task.cancel()
  signal.addEventListener('abort', cancel)
  try {
    await task.promise
  } finally {
    signal.removeEventListener('abort', cancel)
  }
  if (signal.aborted) return
  canvas.width = next.width
  canvas.height = next.height
  canvas.getContext('2d')?.drawImage(next, 0, 0)
  // Safari holds on to the memory of a canvas until it is empty.
  next.width = 0
}

interface PdfCanvasProps {
  className?: string
  /** Said when the page is a picture of its file. A page with its text beside it needs no name. */
  label?: string
  onDraw?: () => void
  onError?: () => void
  page: PDFPageProxy
  /** From the points of the file to CSS pixels. */
  scale: number
}

/** One page of a PDF. Its size on screen is its place's to give. */
export function PdfCanvas({ className, label, onDraw, onError, page, scale }: PdfCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const handlers = useRef({ onDraw, onError })
  useEffect(() => {
    handlers.current = { onDraw, onError }
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const controller = new AbortController()
    drawPage(page, canvas, scale, controller.signal).then(
      () => {
        if (!controller.signal.aborted) handlers.current.onDraw?.()
      },
      () => {
        if (!controller.signal.aborted) handlers.current.onError?.()
      }
    )
    return () => controller.abort()
  }, [page, scale])

  return (
    <canvas
      aria-hidden={label ? undefined : true}
      aria-label={label}
      className={cn('block', className)}
      ref={canvasRef}
      role={label ? 'img' : undefined}
    />
  )
}
