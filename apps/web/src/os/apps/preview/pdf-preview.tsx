import { AppEmptyState } from '@/os/apps/common'
import { Document, Page } from '@/os/files/pdf'
import { Icons } from '@atom63/icons/icons'
import { useWindowMenu } from '@atom63/os63/windowing/components'
import type { ComponentProps } from 'react'
import { useMemo, useRef, useState } from 'react'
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
  const [sizes, setSizes] = useState<PageSize[]>([])
  const [hasFailed, setHasFailed] = useState(false)

  // Every page's size first, so the scroll bar is right and a page has its place before it is drawn.
  const measure = async (pdf: PdfFile) => {
    try {
      const pages = Array.from({ length: pdf.numPages }, (_, index) => pdf.getPage(index + 1))
      setSizes(
        (await Promise.all(pages)).map(page => {
          const { height, width } = page.getViewport({ scale: PIXELS_PER_POINT })
          return { height, width }
        })
      )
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
      onLoadSuccess={pdf => void measure(pdf)}
      onSourceError={() => setHasFailed(true)}
    >
      {sizes.length > 0 && <PdfPages sizes={sizes} src={src} title={title} windowId={windowId} />}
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

function PdfPages({ sizes, src, title, windowId }: PdfPreviewProps & { sizes: PageSize[] }) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const pageRefs = useRef<(HTMLDivElement | null)[]>([])
  const [index, setIndex] = useState(0)
  const size = useMemo(
    () => ({
      height: sizes.reduce((total, page) => total + page.height + GAP, GAP),
      width: Math.max(...sizes.map(page => page.width)) + GAP * 2,
    }),
    [sizes]
  )

  /** The last page that has reached the upper part of the window. */
  const followScroll = () => {
    const viewport = viewportRef.current
    if (!viewport) return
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
      count={sizes.length}
      fileId={src}
      index={index}
      noun="Page"
      onGo={next => pageRefs.current[next]?.scrollIntoView({ block: 'start' })}
      onScroll={followScroll}
      renderThumbnail={position => (
        <Page
          className="shadow-elevation-2"
          loading={null}
          pageNumber={position + 1}
          renderAnnotationLayer={false}
          renderTextLayer={false}
          width={THUMBNAIL_WIDTH}
        />
      )}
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
          {sizes.map((page, position) => (
            <div
              className="shadow-elevation-2 h-(--page-height) w-(--page-width) scroll-mt-(--pdf-gap)"
              key={position}
              ref={element => {
                pageRefs.current[position] = element
              }}
              // eslint-disable-next-line atom63/no-inline-style -- the page's size in the file, at this zoom
              style={
                {
                  '--page-height': `${page.height * scale}px`,
                  '--page-width': `${page.width * scale}px`,
                } as React.CSSProperties
              }
            >
              <Page loading={null} pageNumber={position + 1} scale={scale * PIXELS_PER_POINT} />
            </div>
          ))}
        </div>
      )}
    </PreviewShell>
  )
}
