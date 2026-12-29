import { AppEmptyState, closeWindowCommand } from '@/os/apps/common'
import type { AppProps } from '@/os/types'
import { Icons } from '@atom63/icons/icons'
import { useWindowManager, useWindowMenu } from '@atom63/os63/windowing/components'
import { Button } from '@atom63/ui-react'
import { lazy, Suspense } from 'react'
import { getFileName } from './file-name'
import { PicturePreview } from './picture-preview'
import { TextPreview } from './text-preview'

// The PDF reader is large, so it waits for a PDF.
const PdfPreview = lazy(() => import('./pdf-preview'))

interface PreviewAppProps extends AppProps {
  /** Pictures to go through. */
  images?: readonly string[]
  /** The picture to start with. */
  initialIndex?: number
  /** A Markdown file. */
  markdownUrl?: string
  /** A PDF. */
  src?: string
  title?: string
}

export function PreviewApp({
  images = [],
  initialIndex = 0,
  markdownUrl,
  src,
  title,
  windowId,
}: PreviewAppProps) {
  if (src) {
    return (
      <Suspense>
        <PdfPreview key={src} src={src} title={title ?? getFileName(src)} windowId={windowId} />
      </Suspense>
    )
  }
  if (markdownUrl) {
    return (
      <TextPreview
        title={title ?? getFileName(markdownUrl)}
        url={markdownUrl}
        windowId={windowId}
      />
    )
  }
  if (images.length === 0) return <NoFile windowId={windowId} />
  return (
    <PicturePreview images={images} initialIndex={initialIndex} title={title} windowId={windowId} />
  )
}

function NoFile({ windowId }: { windowId: string }) {
  useWindowMenu(windowId, [{ id: 'file', label: 'File', items: [closeWindowCommand(windowId)] }])
  return (
    <AppEmptyState
      action={
        <Button
          onClick={() => useWindowManager.getState().launchApp('finder', { path: '/Pictures' })}
          size="sm"
        >
          Open Pictures
        </Button>
      }
      description="Open a picture or a PDF from Finder."
      icon={<Icons.image aria-hidden />}
      title="No file open"
    />
  )
}
