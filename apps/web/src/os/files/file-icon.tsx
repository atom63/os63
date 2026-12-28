import { getAppMetadata } from '@/config/apps.metadata'
import { type IconName, Icons, fileTypeIcons } from '@atom63/icons/icons'
import { AppIconRealistic, useOs63 } from '@atom63/os63'
import { cn } from '@atom63/os63/windowing'
import { APP_ICON_ASSETS } from '@atom63/os63/theme-assets'
import type { VfsFileType, VfsItem } from '@/services/vfs'
import { useId } from 'react'

/**
 * Icon for a Finder item that represents an app (has `appId`). Mirrors the
 * canonical pattern used by the desktop/dock/Apps surfaces: render the shared HD
 * asset when the realistic icon theme is active and one exists, otherwise fall
 * back to the item's glyph. Keeps icon resolution on the single shared path.
 */
function FinderAppItemIcon({ item, glyphSize }: { item: VfsItem; glyphSize: number }) {
  const { iconTheme = 'color' } = useOs63()
  if (item.appId && iconTheme === 'realistic' && APP_ICON_ASSETS[item.appId]) {
    return <AppIconRealistic appId={item.appId} className="size-full" />
  }
  const Icon = Icons[resolveItemIcon(item)]
  return <Icon aria-hidden className="text-(--a63-text-accent)" size={glyphSize} />
}

// File type icon components
interface FileIconProps {
  className?: string
  thumbnail?: string
}

// Folder base SVG with inner shadow effects
function FolderBase({ className }: { className?: string }) {
  const id = useId()
  return (
    <svg className={className} fill="none" viewBox="0 0 72 60" xmlns="http://www.w3.org/2000/svg">
      <title>Folder base</title>
      <defs>
        <filter
          colorInterpolationFilters="sRGB"
          filterUnits="userSpaceOnUse"
          height="90"
          id={`${id}-base-shadow`}
          width="72"
          x="0"
          y="-20"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend in="SourceGraphic" in2="BackgroundImageFix" mode="normal" result="shape" />
          <feColorMatrix
            in="SourceAlpha"
            result="hardAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
          />
          <feOffset dy="10" />
          <feGaussianBlur stdDeviation="10" />
          <feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic" />
          <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.3 0" />
          <feBlend in2="shape" mode="normal" result="effect1" />
          <feColorMatrix
            in="SourceAlpha"
            result="hardAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
          />
          <feOffset dy="-40" />
          <feGaussianBlur stdDeviation="10" />
          <feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic" />
          <feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.2 0" />
          <feBlend in2="effect1" mode="normal" result="effect2" />
        </filter>
      </defs>
      <g filter={`url(#${id}-base-shadow)`}>
        <path
          d="M21.3333 0C23.0643 0 24.7486 0.561423 26.1333 1.6L29.8667 4.4C31.2514 5.43858 32.9357 6 34.6667 6H64C68.4183 6 72 9.58172 72 14V52C72 56.4183 68.4183 60 64 60H8C3.58172 60 0 56.4183 0 52V8C0 3.58172 3.58172 0 8 0H21.3333Z"
          fill="currentColor"
        />
      </g>
    </svg>
  )
}

// Folder front SVG with inner shadow effect
function FolderFront({ className }: { className?: string }) {
  const id = useId()
  return (
    <svg className={className} fill="none" viewBox="0 0 72 48" xmlns="http://www.w3.org/2000/svg">
      <title>Folder front</title>
      <defs>
        <filter
          colorInterpolationFilters="sRGB"
          filterUnits="userSpaceOnUse"
          height="58"
          id={`${id}-front-shadow`}
          width="72"
          x="0"
          y="0"
        >
          <feFlood floodOpacity="0" result="BackgroundImageFix" />
          <feBlend in="SourceGraphic" in2="BackgroundImageFix" mode="normal" result="shape" />
          <feColorMatrix
            in="SourceAlpha"
            result="hardAlpha"
            type="matrix"
            values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
          />
          <feOffset dy="10" />
          <feGaussianBlur stdDeviation="10" />
          <feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic" />
          <feColorMatrix type="matrix" values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.3 0" />
          <feBlend in2="shape" mode="normal" result="effect1" />
        </filter>
      </defs>
      <g filter={`url(#${id}-front-shadow)`}>
        <rect fill="currentColor" height="48" rx="8" width="72" />
      </g>
    </svg>
  )
}

function FolderIcon({ className }: FileIconProps) {
  return (
    <div className={cn('group relative', className)}>
      {/* Base Layer - Folder Body */}
      <div className="absolute inset-0 z-0 text-(--a63-text-accent)">
        <FolderBase className="size-full" />
      </div>

      {/* Front Layer - Folder Front */}
      <div className="absolute inset-x-0 bottom-0 z-10 h-4/5 text-(--a63-text-accent)">
        <FolderFront className="size-full" />
      </div>
    </div>
  )
}

function ImageFileIcon({ className, thumbnail }: FileIconProps) {
  const ImageIcon = Icons.fileTypeImage
  return (
    <div className={cn('relative', className)}>
      {thumbnail ? (
        <div className="border-border bg-card group-hover:border-primary/30 duration-normal size-full overflow-hidden rounded-sm border transition-all group-hover:scale-105">
          <img
            alt="Preview"
            className="size-full object-cover"
            height={48}
            loading="lazy"
            src={thumbnail}
            width={48}
          />
        </div>
      ) : (
        <div className="border-border from-primary/10 to-primary/5 group-hover:border-primary/30 group-hover:from-primary/20 group-hover:to-primary/10 duration-normal flex size-full items-center justify-center rounded-sm border bg-gradient-to-br transition-all">
          <ImageIcon aria-hidden className="text-(--a63-text-accent)" size={40} />
        </div>
      )}
    </div>
  )
}

function VideoFileIcon({ className, thumbnail }: FileIconProps) {
  const VideoIcon = Icons.fileTypeVideo
  return (
    <div className={cn('relative', className)}>
      {thumbnail ? (
        <div className="border-border bg-card group-hover:border-primary/30 duration-normal relative size-full overflow-hidden rounded-sm border transition-all group-hover:scale-105">
          <img
            alt="Preview"
            className="size-full object-cover"
            height={48}
            loading="lazy"
            src={thumbnail}
            width={48}
          />
          <div className="bg-media-stage/40 absolute inset-0 flex items-center justify-center">
            <div className="bg-on-media-foreground/90 flex size-8 items-center justify-center rounded-full">
              <svg
                className="size-4 translate-x-0.5 text-(--a63-media-stage)"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <title>Play</title>
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
          </div>
        </div>
      ) : (
        <div className="border-border from-primary/10 to-primary/5 group-hover:border-primary/30 group-hover:from-primary/20 group-hover:to-primary/10 duration-normal flex size-full items-center justify-center rounded-sm border bg-gradient-to-br transition-all">
          <VideoIcon aria-hidden className="text-(--a63-text-accent)" size={40} />
        </div>
      )}
    </div>
  )
}

function GenericFileIcon({ className, type }: FileIconProps & { type: VfsFileType }) {
  const iconName = fileTypeIcons[type] || 'fileTypeUnknown'
  const Icon = Icons[iconName]
  return (
    <div className={cn('relative flex items-center justify-center', className)}>
      <Icon aria-hidden className="text-(--a63-text-accent)" size={48} />
    </div>
  )
}

function resolveItemIcon(item: VfsItem): IconName {
  if (item.appId) {
    const meta = getAppMetadata(item.appId)
    if (typeof meta?.icon === 'string' && meta.icon in Icons) {
      return meta.icon as IconName
    }
  }
  if (item.icon && item.icon in Icons) {
    return item.icon as IconName
  }
  return fileTypeIcons[item.type] || 'fileTypeUnknown'
}

/** A file, drawn to fill the box it is in: a folder, the picture itself, or its kind. */
export function FileIcon({ item }: { item: VfsItem }) {
  switch (item.type) {
    case 'folder':
      return <FolderIcon className="size-full" />
    case 'image':
      return <ImageFileIcon className="size-full" thumbnail={item.thumbnail} />
    case 'video':
      return <VideoFileIcon className="size-full" thumbnail={item.thumbnail} />
    default: {
      if (item.appId) {
        return (
          <div className="flex size-full items-center justify-center">
            <FinderAppItemIcon glyphSize={48} item={item} />
          </div>
        )
      }
      return <GenericFileIcon className="size-full" type={item.type} />
    }
  }
}

/** A file at the size of a line of text. */
export function FileRowIcon({ item }: { item: VfsItem }) {
  if (item.appId) return <FinderAppItemIcon glyphSize={20} item={item} />
  const Icon = Icons[resolveItemIcon(item)]
  return <Icon aria-hidden className="text-(--a63-text-accent)" size={20} />
}
