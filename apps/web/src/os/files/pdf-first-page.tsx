import { cn } from '@atom63/os63/windowing'
import type { PDFPageProxy } from 'pdfjs-dist'
import { type ReactNode, useEffect, useState } from 'react'
import { pdfjs } from './pdf'
import { PdfCanvas } from './pdf-canvas'

interface PdfFirstPageProps {
  className?: string
  name: string
  /** What stands in until the page is drawn. */
  placeholder: ReactNode
  url: string
}

/** The first page of a PDF as a picture: like one, it shrinks to the place it is in. */
export default function PdfFirstPage({ className, name, placeholder, url }: PdfFirstPageProps) {
  const [page, setPage] = useState<PDFPageProxy | null>(null)
  const [status, setStatus] = useState<'drawn' | 'failed' | 'loading'>('loading')

  useEffect(() => {
    let isCurrent = true
    const loading = pdfjs.getDocument({ url })
    loading.promise
      .then(pdf => pdf.getPage(1))
      .then(
        first => {
          if (isCurrent) setPage(first)
        },
        () => {
          if (isCurrent) setStatus('failed')
        }
      )
    return () => {
      isCurrent = false
      void loading.destroy()
    }
  }, [url])

  if (status === 'failed') {
    return <p className="text-muted-foreground text-sm">This PDF can’t be shown.</p>
  }
  return (
    <>
      {status === 'loading' && placeholder}
      {page && (
        <PdfCanvas
          className={cn(
            'shadow-elevation-2 max-h-full max-w-full rounded-sm',
            status === 'loading' && 'invisible absolute',
            className
          )}
          label={`First page of ${name}`}
          onDraw={() => setStatus('drawn')}
          onError={() => setStatus('failed')}
          page={page}
          // Sharp wherever it is shown.
          scale={2}
        />
      )}
    </>
  )
}
