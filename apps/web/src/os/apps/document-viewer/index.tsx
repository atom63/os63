import type { ComponentProps } from 'react'
import { lazy, Suspense } from 'react'

// Lazy-load DocumentViewer — defers react-pdf (422KB) + pdfjs-dist until a PDF is opened
const LazyDocumentViewer = lazy(() =>
  import('./document-viewer').then(m => ({ default: m.DocumentViewer }))
)

export function DocumentViewer(props: ComponentProps<typeof LazyDocumentViewer>) {
  return (
    <Suspense
      fallback={
        <div className="flex h-full items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="border-muted-foreground/20 border-t-muted-foreground size-8 animate-spin rounded-full border-2" />
            <p className="text-muted-foreground text-sm">Loading document viewer...</p>
          </div>
        </div>
      }
    >
      <LazyDocumentViewer {...props} />
    </Suspense>
  )
}
