import { isAppPutAway } from '@/config/apps.metadata'
import { getAllSlideDecks } from '@/os/apps/slides/slides-content'
import {
  getVfsFolderByPath,
  listVfsSidebarFolders,
  type VfsFileType,
  type VfsItem,
} from '@/services/vfs'
import {
  getVirtualFolderByPath,
  getVirtualFolders,
  registerVirtualFolder,
} from './virtual-folder-registry'

export type FileType = VfsFileType

export type FileSystemItem = VfsItem

let _slidesDeckItemsCache: FileSystemItem[] | null = null
let _slidesDeckListRef: unknown = null

function getSlidesDeckItems(): FileSystemItem[] {
  const decks = getAllSlideDecks()
  if (decks === _slidesDeckListRef && _slidesDeckItemsCache) {
    return _slidesDeckItemsCache
  }
  _slidesDeckListRef = decks
  _slidesDeckItemsCache = decks.map(deck => ({
    appId: 'slides',
    id: `slide-${deck.slug}`,
    modified: deck.meta.date,
    name: deck.meta.title,
    path: `/Slides/${deck.slug}`,
    type: 'presentation' as const,
    url: `slides://${deck.slug}`,
  }))
  return _slidesDeckItemsCache
}

// Register slides virtual folder (module-level side effect)
if (!isAppPutAway('slides')) {
  registerVirtualFolder({
    appId: 'slides',
    getItems: getSlidesDeckItems,
    id: 'slides-virtual',
    name: 'Slides',
    path: '/Slides',
    sidebarIcon: 'fileTypePresentation',
  })
}

// Pictures that come with the system. They are added when the folder is read, never saved, so the
// files people have in Pictures stay as they are.
const systemPictures: FileSystemItem[] = [
  { id: 'daybreak-light', name: 'Daybreak Light.webp', file: 'atom63-daybreak-light.webp' },
  { id: 'daybreak-dark', name: 'Daybreak Dark.webp', file: 'atom63-daybreak-dark.webp' },
].map(({ id, name, file }) => ({
  id: `system-picture-${id}`,
  modified: '2026-12-27',
  name,
  path: `/Pictures/${name}`,
  thumbnail: `/wallpaper/abstract/${file}`,
  type: 'image',
  url: `/wallpaper/abstract/${file}`,
}))

function withSystemPictures(item: FileSystemItem): FileSystemItem {
  if (item.path !== '/Pictures') return item
  return { ...item, children: [...(item.children ?? []), ...systemPictures] }
}

/**
 * Get folder contents by path
 */
export function getFolderByPath(path: string): FileSystemItem | null {
  const vf = getVirtualFolderByPath(path)
  if (vf) {
    return {
      appId: vf.appId,
      children: vf.getItems(),
      id: vf.id,
      name: vf.name,
      path: vf.path,
      type: 'folder',
    }
  }
  const folder = getVfsFolderByPath(path)
  if (path === '/' && folder) {
    const virtualItems: FileSystemItem[] = getVirtualFolders().map(v => ({
      appId: v.appId,
      id: v.id,
      name: v.name,
      path: v.path,
      type: 'folder' as const,
    }))
    return {
      ...folder,
      children: [...virtualItems, ...(folder.children ?? []).map(withSystemPictures)],
    }
  }
  return folder && withSystemPictures(folder)
}

/**
 * Get parent path
 */
export function getParentPath(path: string): string {
  if (path === '/') return '/'
  const parts = path.split('/').filter(Boolean)
  parts.pop()
  return parts.length === 0 ? '/' : `/${parts.join('/')}`
}

/**
 * Format file size for display
 */
export function formatFileSize(bytes?: number): string {
  if (bytes === undefined) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Get all folders for sidebar navigation
 */
export function getSidebarFolders(): FileSystemItem[] {
  const virtualItems: FileSystemItem[] = getVirtualFolders().map(v => ({
    appId: v.appId,
    id: v.id,
    name: v.name,
    path: v.path,
    type: 'folder' as const,
  }))
  return [...virtualItems, ...listVfsSidebarFolders()]
}
