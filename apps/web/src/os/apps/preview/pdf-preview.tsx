import { AppEmptyState } from '@/os/apps/common'
import { Document, Page } from '@/os/files/pdf'
import { PdfCanvas } from '@/os/files/pdf-canvas'
import { Icons } from '@atom63/icons/icons'
import { useWindowMenu } from '@atom63/os63/windowing/components'
import type { PDFPageProxy } from 'pdfjs-dist'
import { type ComponentProps, type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import { closeWindowCommand } from '@/os/apps/common'
import { PreviewShell, THUMBNAIL_WIDTH } from './preview-shell'

type PdfFile = Parameters<NonNullable<ComponentProps<typeof Document>['onLoadSuccess']>>[0]

/** Around the pages and between them, at 100%. */
const GAP = 16

/** A PDF is measured in points, 72 to the inch. At 100% it is as large as the web takes an inch to be. */
const PIXELS_PER_POINT = 96 / 72

interface PageSize {
  height: number
  width: number
}

interface PdfPreviewProps {
  src: string
  title: string
  windowId: string
}

export default function PdfPreview({ src, title, windowId }: PdfPreviewProps) {
  const [pages, setPages] = useState<PDFPageProxy[]>([])
  const [hasFailed, setHasFailed] = useState(false)

  // Every page's size first, so the scroll bar is right and a page has its place before it is drawn.
  const readPages = async (pdf: PdfFile) => {
    try {
      const reads = Array.from({ length: pdf.numPages }, (_, index) => pdf.getPage(index + 1))
      setPages(await Promise.all(reads))
    } catch {
      setHasFailed(true)
    }
  }

  if (hasFailed) return <PdfProblem title={title} windowId={windowId} />
  return (
    <Document
      className="h-full"
      file={src}
      loading={null}
      onLoadError={() => setHasFailed(true)}
      onLoadSuccess={pdf => void readPages(pdf)}
      onSourceError={() => setHasFailed(true)}
    >
      {pages.length > 0 && <PdfPages pages={pages} src={src} title={title} windowId={windowId} />}
    </Document>
  )
}

function PdfProblem({ title, windowId }: Omit<PdfPreviewProps, 'src'>) {
  useWindowMenu(windowId, [{ id: 'file', label: 'File', items: [closeWindowCommand(windowId)] }])
  return (
    <AppEmptyState
      description="The file may have moved, or it is damaged."
      icon={<Icons.fileText aria-hidden />}
      title={`“${title}” can’t be opened`}
    />
  )
}

function PdfPages({ pages, src, title, windowId }: PdfPreviewProps & { pages: PDFPageProxy[] }) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const pageRefs = useRef<(HTMLDivElement | null)[]>([])
  const [index, setIndex] = useState(0)
  const { size, sizes } = useMemo(() => {
    const sizes = pages.map(page => {
      const { height, width } = page.getViewport({ scale: PIXELS_PER_POINT })
      return { height, width }
    })
    const size = {
      height: sizes.reduce((total, page) => total + page.height + GAP, GAP),
      width: Math.max(...sizes.map(page => page.width)) + GAP * 2,
    }
    return { size, sizes }
  }, [pages])

  // Where the view went for a page the person asked for. That page is the current one until the view
  // moves on, also where the file ends before the page is at the top.
  const askedTop = useRef<number | null>(null)
  const goTo = (next: number) => {
    setIndex(next)
    pageRefs.current[next]?.scrollIntoView({ block: 'start' })
    askedTop.current = viewportRef.current?.scrollTop ?? null
  }
  const followScroll = () => {
    const viewport = viewportRef.current
    if (!viewport) return
    if (askedTop.current !== null && Math.abs(viewport.scrollTop - askedTop.current) < 2) return
    askedTop.current = null
    // The last page that has reached the upper part of the window.
    const { height, top } = viewport.getBoundingClientRect()
    const isAtEnd = viewport.scrollTop + viewport.clientHeight >= viewport.scrollHeight - 1
    const line = top + height * (isAtEnd ? 1 : 0.4)
    const reached = pageRefs.current.filter(
      page => page && page.getBoundingClientRect().top <= line
    ).length
    setIndex(Math.max(reached - 1, 0))
  }
  return (
    <PreviewShell
      count={pages.length}
      fileId={src}
      index={index}
      noun="Page"
      onGo={goTo}
      onScroll={followScroll}
      renderThumbnail={position => <PdfThumbnail page={pages[position]} />}
      size={size}
      title={title}
      viewportRef={viewportRef}
      windowId={windowId}
    >
      {scale => (
        <div
          className="flex flex-col items-center gap-(--pdf-gap) p-(--pdf-gap)"
          // eslint-disable-next-line atom63/no-inline-style -- the gap grows with the zoom, as the pages do
          style={{ '--pdf-gap': `${GAP * scale}px` } as React.CSSProperties}
        >
          {pages.map((page, position) => (
            <PdfPage
              key={position}
              page={page}
              ref={element => {
                pageRefs.current[position] = element
              }}
              scale={scale}
              size={sizes[position]}
              viewportRef={viewportRef}
            />
          ))}
        </div>
      )}
    </PreviewShell>
  )
}

/** Whether an element is on show or about to be. Only those pages are drawn: a long file has hundreds. */
function useIsNear(
  ref: RefObject<HTMLElement | null>,
  viewportRef?: RefObject<HTMLElement | null>
): boolean {
  const [isNear, setIsNear] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    const observer = new IntersectionObserver(
      entries => setIsNear(entries.at(-1)?.isIntersecting ?? false),
      { root: viewportRef?.current ?? null, rootMargin: '50%' }
    )
    observer.observe(ref.current)
    return () => observer.disconnect()
  }, [ref, viewportRef])
  return isNear
}

/** The value once it has stopped changing. */
function useSettled(value: number): number {
  const [settled, setSettled] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), 150)
    return () => clearTimeout(timer)
  }, [value])
  return settled
}

interface PdfPageProps {
  page: PDFPageProxy
  ref: (element: HTMLDivElement | null) => void
  scale: number
  size: PageSize | undefined
  viewportRef: RefObject<HTMLElement | null>
}

function PdfPage({ page, ref, scale, size, viewportRef }: PdfPageProps) {
  const pageRef = useRef<HTMLDivElement | null>(null)
  const isNear = useIsNear(pageRef, viewportRef)
  // While the zoom moves, the page stretches with it. It is drawn again when the zoom rests.
  const drawnScale = useSettled(scale)
  if (!size) return null

  return (
    <div
      className="shadow-elevation-2 outline-border relative h-(--page-height) w-(--page-width) shrink-0 scroll-mt-(--pdf-gap) overflow-hidden outline-1"
      ref={element => {
        pageRef.current = element
        ref(element)
      }}
      // eslint-disable-next-line atom63/no-inline-style -- the page's size in the file, at this zoom
      style={
        {
          '--page-height': `${size.height * scale}px`,
          '--page-width': `${size.width * scale}px`,
          '--text-scale': scale / drawnScale,
        } as React.CSSProperties
      }
    >
      {isNear && (
        <>
          <PdfCanvas className="size-full" page={page} scale={drawnScale * PIXELS_PER_POINT} />
          <div className="absolute start-0 top-0 origin-top-left scale-(--text-scale)">
            <Page
              className="bg-transparent!"
              loading={null}
              pageNumber={page.pageNumber}
              renderMode="none"
              scale={drawnScale * PIXELS_PER_POINT}
            />
          </div>
        </>
      )}
    </div>
  )
}

function PdfThumbnail({ page }: { page: PDFPageProxy | undefined }) {
  const ref = useRef<HTMLSpanElement>(null)
  const isNear = useIsNear(ref)
  if (!page) return null

  const { height, width } = page.getViewport({ scale: 1 })
  return (
    <span
      className="shadow-elevation-2 block h-(--thumbnail-height) w-(--thumbnail-width)"
      ref={ref}
      // eslint-disable-next-line atom63/no-inline-style -- the shape of the page
      style={
        {
          '--thumbnail-height': `${(THUMBNAIL_WIDTH * height) / width}px`,
          '--thumbnail-width': `${THUMBNAIL_WIDTH}px`,
        } as React.CSSProperties
      }
    >
      {isNear && <PdfCanvas className="size-full" page={page} scale={THUMBNAIL_WIDTH / width} />}
    </span>
  )
}
