import { cn } from '@atom63/os63/windowing'
import { useEffect, useRef, useState } from 'react'
import { pdfjs } from './pdf'

interface PdfFirstPageProps {
  className?: string
  name: string
  url: string
}

/** Drawn at twice its size, so it is sharp wherever it is shown. */
const SCALE = 2

/** The first page of a PDF as a picture: like one, it shrinks to the place it is in. */
export default function PdfFirstPage({ className, name, url }: PdfFirstPageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<{ status: 'drawn' | 'failed'; url: string } | null>(null)
  const status = state?.url === url ? state.status : 'loading'

  useEffect(() => {
    let isCurrent = true
    const loading = pdfjs.getDocument({ url })
    const draw = async () => {
      const page = await (await loading.promise).getPage(1)
      const canvas = canvasRef.current
      if (!isCurrent || !canvas) return
      const viewport = page.getViewport({ scale: SCALE })
      canvas.width = viewport.width
      canvas.height = viewport.height
      await page.render({ canvas, viewport }).promise
      if (isCurrent) setState({ status: 'drawn', url })
    }
    draw().catch(() => {
      if (isCurrent) setState({ status: 'failed', url })
    })
    return () => {
      isCurrent = false
      void loading.destroy()
    }
  }, [url])

  if (status === 'failed') {
    return <p className="text-muted-foreground text-sm">This PDF can’t be shown.</p>
  }
  return (
    <canvas
      aria-label={`First page of ${name}`}
      className={cn(
        'shadow-elevation-2 max-h-full max-w-full rounded-sm',
        status === 'loading' && 'invisible',
        className
      )}
      ref={canvasRef}
      role="img"
    />
  )
}
