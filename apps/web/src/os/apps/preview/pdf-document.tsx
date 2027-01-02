import { Document, Page } from '@/os/files/pdf'
import { PdfCanvas } from '@/os/files/pdf-canvas'
import type { PDFPageProxy } from 'pdfjs-dist'
import {
  type ComponentProps,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import { PDF_GAP, PIXELS_PER_POINT } from './pdf-size'
import { THUMBNAIL_WIDTH } from './preview-shell'

type PdfFile = Parameters<NonNullable<ComponentProps<typeof Document>['onLoadSuccess']>>[0]

interface PageSize {
  height: number
  width: number
}

interface PdfDocumentProps {
  /** Where each page is, for the window to scroll to. */
  onPageElement: (position: number, element: HTMLDivElement | null) => void
  onError: () => void
  onPages: (pages: PDFPageProxy[]) => void
  pages: readonly PDFPageProxy[] | null
  /** What stands in until the pages are known. */
  placeholder: ReactNode
  scale: number
  sizes: readonly PageSize[]
  src: string
  viewportRef: RefObject<HTMLElement | null>
}

/** The pages of a PDF. The reader is large, so this file waits for a PDF. */
export default function PdfDocument({
  onError,
  onPageElement,
  onPages,
  pages,
  placeholder,
  scale,
  sizes,
  src,
  viewportRef,
}: PdfDocumentProps) {
  // Every page's size first, so the scroll bar is right and a page has its place before it is drawn.
  const readPages = async (pdf: PdfFile) => {
    try {
      const reads = Array.from({ length: pdf.numPages }, (_, index) => pdf.getPage(index + 1))
      onPages(await Promise.all(reads))
    } catch {
      onError()
    }
  }

  return (
    <Document
      file={src}
      loading={placeholder as ComponentProps<typeof Document>['loading']}
      onLoadError={onError}
      onLoadSuccess={pdf => void readPages(pdf)}
      onSourceError={onError}
    >
      {pages ? (
        <div
          className="flex flex-col items-center gap-(--pdf-gap) p-(--pdf-gap)"
          // eslint-disable-next-line atom63/no-inline-style -- the gap grows with the zoom, as the pages do
          style={{ '--pdf-gap': `${PDF_GAP * scale}px` } as React.CSSProperties}
        >
          {pages.map((page, position) => (
            <PdfPage
              key={position}
              page={page}
              ref={element => onPageElement(position, element)}
              scale={scale}
              size={sizes[position]}
              viewportRef={viewportRef}
            />
          ))}
        </div>
      ) : (
        placeholder
      )}
    </Document>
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

export function PdfThumbnail({ page }: { page: PDFPageProxy | undefined }) {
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
