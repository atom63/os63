import { appMetadata, getAppName, isAppPutAway } from '@/config/apps.metadata'
import { getAllSlideDecks } from '@/os/apps/slides/slides-content'
import { usePersonalizationStore } from '@/stores/personalization-store'
import type { OsSystemId } from '@atom63/os63/windowing'
import {
  getSystemFiles,
  getVfsFolderByPath,
  listVfsSidebarFolders,
  type VfsFileType,
  VFS_TRASH_ID,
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

/** The apps of the system. They are not files, so they are never saved, moved or renamed. */
const getApplications = (system: OsSystemId): FileSystemItem[] =>
  appMetadata
    .filter(app => !isAppPutAway(app.id) && !('isHelper' in app && app.isHelper))
    .map(app => ({ id: app.id, name: getAppName(app, system) }))
    .map(({ id, name }) => ({
      appId: id,
      id: `app-${id}`,
      name,
      path: `/Applications/${name}`,
      type: 'unknown',
    }))

function withSystemFiles(item: FileSystemItem): FileSystemItem {
  const systemFiles =
    item.path === '/Applications'
      ? getApplications(usePersonalizationStore.getState().osSystem)
      : getSystemFiles(item.path)
  if (systemFiles.length === 0) return item
  return { ...item, children: [...(item.children ?? []), ...systemFiles] }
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
      children: [
        ...virtualItems,
        // The Trash is a place of its own, in the sidebar and the Go menu.
        ...(folder.children ?? []).filter(({ id }) => id !== VFS_TRASH_ID).map(withSystemFiles),
      ],
    }
  }
  return folder && withSystemFiles(folder)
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
