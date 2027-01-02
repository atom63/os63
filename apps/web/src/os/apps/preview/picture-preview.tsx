import { AppEmptyState } from '@/os/apps/common'
import { Icons } from '@atom63/icons/icons'
import { getSystemFileDimensions } from '@/services/vfs'
import { LoadingRegion, Skeleton } from '@atom63/ui-react'
import { cn } from '@atom63/os63/windowing'
import { useRef, useState } from 'react'
import { getFileName } from './file-name'
import { PreviewShell, THUMBNAIL_WIDTH } from './preview-shell'

interface PicturePreviewProps {
  images: readonly string[]
  initialIndex: number
  title?: string
  windowId: string
}

export function PicturePreview({ images, initialIndex, title, windowId }: PicturePreviewProps) {
  const [index, setIndex] = useState(Math.min(Math.max(initialIndex, 0), images.length - 1))
  const src = images[index] ?? ''
  const [loaded, setLoaded] = useState<{ height: number; src: string; width: number } | null>(null)
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const isLoaded = loaded?.src === src
  const size = isLoaded ? loaded : (getSystemFileDimensions(src) ?? null)
  const name = (images.length === 1 && title) || getFileName(src) || 'Picture'
  const viewportRef = useRef<HTMLDivElement>(null)

  // A mouse takes hold of a picture larger than the window. Fingers and wheels scroll it.
  const [isHeld, setIsHeld] = useState(false)
  const handlePointerDown = (event: React.PointerEvent) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setIsHeld(true)
  }

  return (
    <PreviewShell
      count={images.length}
      fileId={src}
      index={index}
      noun="Picture"
      onGo={setIndex}
      renderThumbnail={position => (
        <img
          alt=""
          className="max-h-24 rounded-sm object-contain"
          draggable={false}
          src={images[position]}
          width={THUMBNAIL_WIDTH}
        />
      )}
      size={size}
      title={name}
      viewportRef={viewportRef}
      windowId={windowId}
    >
      {scale =>
        failedSrc === src ? (
          <AppEmptyState
            description="The file may have moved, or it is not a picture."
            icon={<Icons.image aria-hidden />}
            title={`“${name}” can’t be opened`}
          />
        ) : (
          <div className="relative">
            {!isLoaded && size && (
              <LoadingRegion
                className="absolute inset-0"
                // eslint-disable-next-line atom63/no-component-override -- gap: a Skeleton has no square shape, and a picture has square corners.
                fallback={<Skeleton className="size-full rounded-none" />}
                loading
              />
            )}
            <img
              alt={name}
              className={cn(
                'block max-w-none select-none',
                !isLoaded && 'invisible',
                isHeld ? 'cursor-grabbing' : 'cursor-grab'
              )}
              draggable={false}
              height={size ? size.height * scale : undefined}
              key={src}
              onError={() => setFailedSrc(src)}
              onLoad={({ currentTarget: { naturalHeight, naturalWidth } }) =>
                // An SVG without a size of its own has none to give.
                setLoaded({ height: naturalHeight || 512, src, width: naturalWidth || 512 })
              }
              onLostPointerCapture={() => setIsHeld(false)}
              onPointerDown={handlePointerDown}
              onPointerMove={({ movementX, movementY }) => {
                if (isHeld) viewportRef.current?.scrollBy(-movementX, -movementY)
              }}
              src={src}
              width={size ? size.width * scale : undefined}
            />
          </div>
        )
      }
    </PreviewShell>
  )
}
