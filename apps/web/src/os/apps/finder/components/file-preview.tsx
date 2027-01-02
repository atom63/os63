import { useFileWords } from '@/os/files/file-words'
import { FileIcon } from '@/os/files/file-icon'
import { MarkdownText, useFileText } from '@/os/files/text-file'
import { getSystemFileDimensions, readVfsTextFile } from '@/services/vfs'
import { LoadingRegion, Skeleton } from '@atom63/ui-react'
import { cn } from '@atom63/os63/windowing'
import { WindowScrollArea } from '@atom63/os63/windowing/components'
import { lazy, type ReactNode, Suspense, useState } from 'react'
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
      <LoadedPicture
        className={className}
        key={item.url}
        name={item.name}
        onSize={onSize}
        url={item.url}
      />
    )
  }
  if (item.type === 'pdf' && item.url) {
    const placeholder = <PictureSkeleton className={className} url={item.url} />
    return (
      <Suspense fallback={placeholder}>
        <PdfFirstPage
          className={className}
          key={item.url}
          name={item.name}
          placeholder={placeholder}
          url={item.url}
        />
      </Suspense>
    )
  }
  if (item.type === 'markdown' && item.url) {
    return <MarkdownPicture className={className} key={item.url} name={item.name} url={item.url} />
  }
  const text = readVfsTextFile(item.contentId)
  if (text !== null && item.type !== 'image') {
    return (
      <TextSheet className={className} name={item.name}>
        <pre className="font-mono text-xs break-words whitespace-pre-wrap">{text}</pre>
      </TextSheet>
    )
  }
  return (
    <div aria-hidden className="size-28">
      <FileIcon item={item} />
    </div>
  )
}

interface PictureSkeletonProps {
  className?: string
  url: string
}

/** The shape of a picture or a page while it is on its way. */
export function PictureSkeleton({ className, url }: PictureSkeletonProps) {
  const { height, width } = getSystemFileDimensions(url) ?? { height: 480, width: 640 }
  return (
    <LoadingRegion
      className="flex size-full items-center justify-center"
      fallback={
        // As an image does, a drawing keeps its shape in whatever room there is.
        <svg
          aria-hidden
          className={cn('block h-auto max-h-full w-auto max-w-full min-w-0 rounded-sm', className)}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          width={width}
        >
          <foreignObject height="100%" width="100%">
            <Skeleton animated={false} className="size-full" />
          </foreignObject>
        </svg>
      }
      loading
    />
  )
}

interface LoadedPictureProps extends PictureSkeletonProps {
  name: string
  onSize?: (size: string) => void
}

function LoadedPicture({ className, name, onSize, url }: LoadedPictureProps) {
  const [isLoaded, setIsLoaded] = useState(false)
  return (
    <>
      {!isLoaded && <PictureSkeleton className={className} url={url} />}
      <img
        alt={name}
        className={cn(
          'max-h-full max-w-full rounded-sm object-contain',
          !isLoaded && 'invisible absolute',
          className
        )}
        draggable={false}
        onError={() => setIsLoaded(true)}
        onLoad={({ currentTarget: { naturalHeight, naturalWidth } }) => {
          setIsLoaded(true)
          onSize?.(`${naturalWidth} × ${naturalHeight}`)
        }}
        src={url}
      />
    </>
  )
}

interface TextSheetProps {
  children: ReactNode
  className?: string
  name: string
}

/** A sheet of text, which scrolls. */
function TextSheet({ children, className, name }: TextSheetProps) {
  return (
    // The sheet is as tall as its text up to the height it is given, and the text scrolls from there.
    <div
      className={cn(
        'bg-background text-foreground flex max-h-full w-full flex-col rounded-sm',
        className
      )}
      data-file-text=""
    >
      <WindowScrollArea
        className="flex flex-col"
        orientation="vertical"
        scrollFade="vertical"
        viewportProps={{ 'aria-label': name, role: 'group' }}
      >
        <div className="p-group">{children}</div>
      </WindowScrollArea>
    </div>
  )
}

interface MarkdownPictureProps {
  className?: string
  name: string
  url: string
}

function MarkdownPicture({ className, name, url }: MarkdownPictureProps) {
  const read = useFileText(url)
  if (read === 'failed') {
    return <p className="text-muted-foreground text-sm">This text can’t be shown.</p>
  }
  return (
    <TextSheet className={className} name={name}>
      <MarkdownText text={read?.text ?? null} />
    </TextSheet>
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

/** What is known of a picture before it has loaded. */
function getKnownSize({ type, url }: FileSystemItem): string | null {
  const known = type === 'image' && url ? getSystemFileDimensions(url) : undefined
  return known ? `${known.width} × ${known.height}` : null
}

/** The selected files at the side of the window: how one looks, and what is known about it. */
export function FilePreviewPane({ items }: { items: readonly FileSystemItem[] }) {
  const words = useFileWords()
  const [dimensions, setDimensions] = useState<{ id: string; size: string } | null>(null)
  const item = items.at(0)
  if (!item || items.length > 1) {
    return (
      <p className="text-muted-foreground p-inset m-auto text-center text-sm">
        {item ? `${items.length} items selected` : 'Nothing selected'}
      </p>
    )
  }

  const where = getParentPath(item.path).replace(/^\/Trash(?=\/|$)/, `/${words.trash}`)
  const rows = [
    ['Where', where === '/' ? 'Home' : where.slice(1).replaceAll('/', ' › ')],
    ['Modified', formatFileDate(item.modified)],
    ['Dimensions', dimensions?.id === item.id ? dimensions.size : getKnownSize(item)],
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
