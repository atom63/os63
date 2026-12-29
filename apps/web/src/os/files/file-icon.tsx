import { getAppMetadata } from '@/config/apps.metadata'
import { type IconName, Icons, fileTypeIcons } from '@atom63/icons/icons'
import { AppIconRealistic } from '@atom63/os63'
import { cn } from '@atom63/os63/windowing'
import { APP_ICON_ASSETS } from '@atom63/os63/theme-assets'
import type { VfsFileType, VfsItem } from '@/services/vfs'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { useId } from 'react'

/**
 * Icon for a Finder item that represents an app (has `appId`). Mirrors the
 * canonical pattern used by the desktop/dock/Apps surfaces: render the shared HD
 * asset when one exists, otherwise fall back to the item's glyph. Keeps icon resolution on the single shared path.
 */
function FinderAppItemIcon({ item, glyphSize }: { item: VfsItem; glyphSize: number }) {
  if (item.appId && APP_ICON_ASSETS[item.appId]) {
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

/** The mark on the folders that come with the system. */
const PLACE_ICONS: Partial<Record<string, IconName>> = {
  applications: 'dashboard',
  audio: 'musicNote',
  desktop: 'monitor',
  documents: 'file',
  downloads: 'download',
  pictures: 'image',
}

/** Our own folder: a deeper back with a tab, and a lighter front that catches the light at its top edge. */
function FolderIcon({ className, placeId }: FileIconProps & { placeId?: string }) {
  const id = useId()
  // Folders are blue on a Mac and yellow on Windows.
  const isMac = usePersonalizationStore(state => state.osSystem === 'macos')
  const front = isMac ? 'text-(--a63-category-sky)' : 'text-(--a63-category-yellow)'
  const back = isMac
    ? 'text-[color-mix(in_oklch,var(--a63-category-sky)_45%,var(--a63-category-blue))]'
    : 'text-(--a63-category-amber)'
  const markName = placeId ? PLACE_ICONS[placeId] : undefined
  const Mark = markName && Icons[markName]
  return (
    <div className={cn('@container relative flex items-center justify-center', className)}>
      <svg aria-hidden className="size-full" fill="none" viewBox="0 0 72 60">
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop className="[stop-color:var(--a63-on-media-foreground)]" stopOpacity="0.38" />
            <stop
              className="[stop-color:var(--a63-on-media-foreground)]"
              offset="1"
              stopOpacity="0"
            />
          </linearGradient>
        </defs>
        <path
          className={back}
          d="M9 2h15.5c1.8 0 3.5.6 4.9 1.7l3 2.4A8 8 0 0 0 37.300 8H63a7 7 0 0 1 7 7v30H2V9a7 7 0 0 1 7-7Z"
          fill="currentColor"
        />
        <g className={front}>
          <rect fill="currentColor" height="44" rx="7" width="68" x="2" y="14" />
        </g>
        <rect fill={`url(#${id})`} height="44" rx="7" width="68" x="2" y="14" />
        <path
          className="[stroke:var(--a63-on-media-foreground)]"
          d="M9 14.500h54"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />
      </svg>
      {Mark && (
        <Mark
          aria-hidden
          className={cn(
            'absolute top-2/5 size-1/3!',
            isMac ? `${back} opacity-80` : 'text-(--a63-category-orange)'
          )}
        />
      )}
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
      return <FolderIcon className="size-full" placeId={item.id} />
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
export function FileRowIcon({ isOnAccent, item }: { isOnAccent?: boolean; item: VfsItem }) {
  if (item.type === 'folder') return <FolderIcon className="size-full" />
  if (item.appId) return <FinderAppItemIcon glyphSize={20} item={item} />
  if (item.thumbnail) {
    return (
      <img
        alt=""
        className="size-full rounded-xs object-cover"
        loading="lazy"
        src={item.thumbnail}
      />
    )
  }
  const Icon = Icons[resolveItemIcon(item)]
  return (
    <Icon
      aria-hidden
      className={
        isOnAccent ? undefined : 'text-(--a63-text-accent) in-data-highlighted:text-current'
      }
      size={20}
    />
  )
}
