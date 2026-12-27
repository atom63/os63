import { closeWindowCommand } from '@/os/apps/common'
import {
  useWindowManager,
  useWindowMenu,
  useWindowScroll,
  WindowScrollArea,
} from '@/os/components/window'
import { Prose, Skeleton } from '@atom63/ui-react'
import { FileText } from 'lucide-react'
import { lazy, memo, Suspense, useEffect, useState } from 'react'

const Markdown = lazy(() => import('react-markdown'))

interface MarkdownViewerAppProps {
  appId: string
  markdownUrl?: string
  windowId: string
}

function MarkdownViewerAppComponent({ markdownUrl, windowId }: MarkdownViewerAppProps) {
  const [content, setContent] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const isFocused = useWindowManager(state => state.focusedWindowId === windowId)
  const scrollRef = useWindowScroll<HTMLDivElement>(`${windowId}-md`, isFocused)

  useWindowMenu(windowId, [{ id: 'file', label: 'File', items: [closeWindowCommand(windowId)] }])

  useEffect(() => {
    if (!markdownUrl) {
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    fetch(markdownUrl)
      .then(r => r.text())
      .then(text => setContent(text))
      .catch(() => setContent(null))
      .finally(() => setIsLoading(false))
  }, [markdownUrl])

  if (!markdownUrl) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <FileText className="text-muted-foreground mx-auto mb-4 size-12" />
          <p className="text-muted-foreground text-xs">No file specified.</p>
        </div>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <Skeleton className="mb-4 h-6 w-64 rounded-lg" />
        <div className="space-y-3">
          <Skeleton className="h-4 w-full rounded-lg" />
          <Skeleton className="h-4 w-5/6 rounded-lg" />
          <Skeleton className="h-4 w-4/6 rounded-lg" />
        </div>
      </div>
    )
  }

  if (!content) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <FileText className="text-muted-foreground mx-auto mb-4 size-12" />
          <p className="text-muted-foreground text-xs">Failed to load content.</p>
        </div>
      </div>
    )
  }

  return (
    <WindowScrollArea viewportRef={scrollRef}>
      <div className="mx-auto max-w-3xl p-6">
        <Prose render={<article />} size="sm">
          <Suspense fallback={<p className="text-muted-foreground text-sm">Loading...</p>}>
            <Markdown>{content}</Markdown>
          </Suspense>
        </Prose>
      </div>
    </WindowScrollArea>
  )
}

export const MarkdownViewerApp = memo(MarkdownViewerAppComponent)
