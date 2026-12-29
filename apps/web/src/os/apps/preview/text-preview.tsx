import { AppEmptyState, closeWindowCommand } from '@/os/apps/common'
import { MarkdownText, useFileText } from '@/os/files/text-file'
import { Icons } from '@atom63/icons/icons'
import {
  useWindowManager,
  useWindowMenu,
  useWindowScroll,
  WindowChrome,
  WindowScrollArea,
} from '@atom63/os63/windowing/components'

interface TextPreviewProps {
  title: string
  url: string
  windowId: string
}

/** A Markdown file, as a page to read. */
export function TextPreview({ title, url, windowId }: TextPreviewProps) {
  const read = useFileText(url)
  const isFocused = useWindowManager(state => state.focusedWindowId === windowId)
  const scrollRef = useWindowScroll<HTMLDivElement>(`${windowId}-text`, isFocused)
  useWindowMenu(windowId, [{ id: 'file', label: 'File', items: [closeWindowCommand(windowId)] }])

  if (read === 'failed') {
    return (
      <AppEmptyState
        description="The file may have moved, or it is not a text file."
        icon={<Icons.fileText aria-hidden />}
        title={`“${title}” can’t be opened`}
      />
    )
  }
  return (
    <div className="flex h-full overflow-hidden" data-slot="preview-app">
      <WindowChrome title={title} />
      <WindowScrollArea aria-label={title} role="group" viewportRef={scrollRef}>
        <div className="p-section mx-auto max-w-3xl">
          {read && <MarkdownText text={read.text} />}
        </div>
      </WindowScrollArea>
    </div>
  )
}
