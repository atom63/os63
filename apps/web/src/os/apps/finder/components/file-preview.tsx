import { FileIcon } from '@/os/files/file-icon'
import { MarkdownText, useFileText } from '@/os/files/text-file'
import { readVfsTextFile } from '@/services/vfs'
import { cn } from '@atom63/os63/windowing'
import { lazy, Suspense, useState } from 'react'
import { formatFileDate, getFileKind } from '../file-query'
import { type FileSystemItem, formatFileSize, getParentPath } from '../file-system'

// The PDF reader is large, so it waits for a PDF.
const PdfFirstPage = lazy(() => import('@/os/files/pdf-first-page'))

interface FilePictureProps {
  className?: string
  item: FileSystemItem
  onSize?: (size: string) => void
}

/** The file itself where it can be shown, or else its icon. */
export function FilePicture({ className, item, onSize }: FilePictureProps) {
  if (item.type === 'image' && item.url) {
    return (
      <img
        alt={item.name}
        className={cn('max-h-full max-w-full rounded-sm object-contain', className)}
        draggable={false}
        onLoad={({ currentTarget: { naturalHeight, naturalWidth } }) =>
          onSize?.(`${naturalWidth} × ${naturalHeight}`)
        }
        src={item.url}
      />
    )
  }
  if (item.type === 'pdf' && item.url) {
    return (
      <Suspense>
        <PdfFirstPage className={className} key={item.url} name={item.name} url={item.url} />
      </Suspense>
    )
  }
  if (item.type === 'markdown' && item.url) {
    return <MarkdownPicture className={className} key={item.url} name={item.name} url={item.url} />
  }
  const text = readVfsTextFile(item.contentId)
  if (text !== null && item.type !== 'image') {
    return (
      <pre
        className={cn(
          'bg-background text-foreground size-full overflow-auto rounded-sm p-3 font-mono text-xs whitespace-pre-wrap',
          className
        )}
      >
        {text}
      </pre>
    )
  }
  return (
    <div aria-hidden className="size-28">
      <FileIcon item={item} />
    </div>
  )
}

interface MarkdownPictureProps {
  className?: string
  name: string
  url: string
}

/** The text on a sheet of its own, which scrolls. */
function MarkdownPicture({ className, name, url }: MarkdownPictureProps) {
  const read = useFileText(url)
  if (read === 'failed') {
    return <p className="text-muted-foreground text-sm">This text can’t be shown.</p>
  }
  return (
    <div
      aria-label={name}
      className={cn(
        'bg-background p-group size-full overflow-auto rounded-sm focus-visible:outline-2',
        className
      )}
      role="group"
      // Someone without a mouse scrolls it too.
      tabIndex={0}
    >
      {read && <MarkdownText text={read.text} />}
    </div>
  )
}

const getItemCount = ({ children = [] }: FileSystemItem) =>
  `${children.length} ${children.length === 1 ? 'item' : 'items'}`

/** `WEBP image`, or for a folder how much is in it. */
export const getFileSummary = (item: FileSystemItem) =>
  [
    item.type === 'folder' ? getItemCount(item) : getFileKind(item),
    item.type !== 'folder' && formatFileSize(item.size),
  ]
    .filter(Boolean)
    .join(' · ')

/** The selected files at the side of the window: how one looks, and what is known about it. */
export function FilePreviewPane({ items }: { items: readonly FileSystemItem[] }) {
  const [dimensions, setDimensions] = useState<{ id: string; size: string } | null>(null)
  const item = items.at(0)
  if (!item || items.length > 1) {
    return (
      <p className="text-muted-foreground p-inset m-auto text-center text-sm">
        {item ? `${items.length} items selected` : 'Nothing selected'}
      </p>
    )
  }

  const where = getParentPath(item.path)
  const rows = [
    ['Where', where === '/' ? 'Home' : where.slice(1).replaceAll('/', ' › ')],
    ['Modified', formatFileDate(item.modified)],
    ['Dimensions', dimensions?.id === item.id ? dimensions.size : null],
  ].filter(([, value]) => value)

  return (
    <div className="gap-group p-inset flex flex-col">
      <div className="flex h-44 items-center justify-center">
        <FilePicture item={item} onSize={size => setDimensions({ id: item.id, size })} />
      </div>
      <div>
        <p className="text-foreground text-sm font-semibold break-words">{item.name}</p>
        <p className="text-muted-foreground text-xs">{getFileSummary(item)}</p>
      </div>
      <dl className="gap-tight flex flex-col text-xs">
        {rows.map(([label, value]) => (
          <div className="gap-item flex justify-between" key={label}>
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="text-foreground min-w-0 text-end break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
