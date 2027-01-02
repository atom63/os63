import { AppEmptyState, closeWindowCommand } from '@/os/apps/common'
import { getSystemFileDimensions } from '@/services/vfs'
import { Icons } from '@atom63/icons/icons'
import { useWindowMenu } from '@atom63/os63/windowing/components'
import { LoadingRegion, Skeleton } from '@atom63/ui-react'
import type { PDFPageProxy } from 'pdfjs-dist'
import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import { PDF_GAP, PIXELS_PER_POINT } from './pdf-size'
import { PreviewShell, THUMBNAIL_WIDTH } from './preview-shell'

const loadDocument = () => import('./pdf-document')
const PdfDocument = lazy(loadDocument)
const PdfThumbnail = lazy(() => loadDocument().then(module => ({ default: module.PdfThumbnail })))

interface PdfPreviewProps {
  src: string
  title: string
  windowId: string
}

/** A PDF in its window, which is there before the reader and the file are: its pages are blank until then. */
export function PdfPreview({ src, title, windowId }: PdfPreviewProps) {
  const [pages, setPages] = useState<PDFPageProxy[] | null>(null)
  const [hasFailed, setHasFailed] = useState(false)
  const viewportRef = useRef<HTMLDivElement>(null)
  const pageRefs = useRef<(HTMLDivElement | null)[]>([])
  const [index, setIndex] = useState(0)
  const { size, sizes } = useMemo(() => {
    const known = getSystemFileDimensions(src)
    const sizes = pages
      ? pages.map(page => {
          const { height, width } = page.getViewport({ scale: PIXELS_PER_POINT })
          return { height, width }
        })
      : Array.from({ length: known?.pages ?? 0 }, () => ({
          height: known?.height ?? 0,
          width: known?.width ?? 0,
        }))
    const size =
      sizes.length > 0
        ? {
            height: sizes.reduce((total, page) => total + page.height + PDF_GAP, PDF_GAP),
            width: Math.max(...sizes.map(page => page.width)) + PDF_GAP * 2,
          }
        : null
    return { size, sizes }
  }, [pages, src])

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
  if (hasFailed) return <PdfProblem title={title} windowId={windowId} />
  return (
    <PreviewShell
      count={Math.max(sizes.length, 1)}
      fileId={src}
      index={index}
      noun="Page"
      onGo={goTo}
      onScroll={followScroll}
      renderThumbnail={position => {
        const blank = (
          <BlankPage
            scale={THUMBNAIL_WIDTH / (sizes[position]?.width ?? 1)}
            size={sizes[position]}
          />
        )
        return pages ? (
          <Suspense fallback={blank}>
            <PdfThumbnail page={pages[position]} />
          </Suspense>
        ) : (
          blank
        )
      }}
      size={size}
      title={title}
      viewportRef={viewportRef}
      windowId={windowId}
    >
      {scale => {
        const placeholder = (
          <LoadingRegion
            className="flex flex-col items-center gap-(--pdf-gap) p-(--pdf-gap)"
            fallback={sizes.map((page, position) => (
              <BlankPage key={position} scale={scale} size={page} />
            ))}
            loading
            // eslint-disable-next-line atom63/no-inline-style -- the gap grows with the zoom, as the pages do
            style={{ '--pdf-gap': `${PDF_GAP * scale}px` } as React.CSSProperties}
          />
        )
        return (
          <Suspense fallback={placeholder}>
            <PdfDocument
              onError={() => setHasFailed(true)}
              onPageElement={(position, element) => {
                pageRefs.current[position] = element
              }}
              onPages={setPages}
              pages={pages}
              placeholder={placeholder}
              scale={scale}
              sizes={sizes}
              src={src}
              viewportRef={viewportRef}
            />
          </Suspense>
        )
      }}
    </PreviewShell>
  )
}

interface BlankPageProps {
  scale: number
  size: { height: number; width: number } | undefined
}

/** A page that is on its way. */
function BlankPage({ scale, size }: BlankPageProps) {
  if (!size) return null
  return (
    <Skeleton
      // eslint-disable-next-line atom63/no-component-override -- gap: a Skeleton has no square shape, and a page has square corners.
      className="h-(--page-height) w-(--page-width) shrink-0 rounded-none"
      // eslint-disable-next-line atom63/no-inline-style -- the page's size in the file, at this zoom
      style={
        {
          '--page-height': `${size.height * scale}px`,
          '--page-width': `${size.width * scale}px`,
        } as React.CSSProperties
      }
    />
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
