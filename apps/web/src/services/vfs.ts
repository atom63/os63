export type VfsFileType =
  | 'folder'
  | 'image'
  | 'video'
  | 'document'
  | 'pdf'
  | 'markdown'
  | 'code'
  | 'archive'
  | 'audio'
  | 'presentation'
  | 'unknown'

export interface VfsItem {
  appId?: string
  children?: VfsItem[]
  contentId?: string
  icon?: string
  id: string
  modified?: string
  name: string
  path: string
  size?: number
  thumbnail?: string
  type: VfsFileType
  url?: string
}

interface CreateVfsTextFileInput {
  content: string
  folderPath: string
  name: string
  thumbnail?: string
  type: Exclude<VfsFileType, 'folder'>
}

const VFS_ROOT_KEY = 'os63-vfs-root-v1'
const VFS_CONTENT_PREFIX = 'os63-vfs-content-v1:'
export const VFS_CHANGE_EVENT = 'os63:vfs-change'

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function todayString(): string {
  return new Date().toISOString().slice(0, 10)
}

function cloneRoot(root: VfsItem): VfsItem {
  return JSON.parse(JSON.stringify(root)) as VfsItem
}

function createFolder(id: string, name: string, path: string): VfsItem {
  return { children: [], id, name, path, type: 'folder' }
}

function createSeedRoot(): VfsItem {
  return {
    children: [
      createFolder('desktop', 'Desktop', '/Desktop'),
      createFolder('documents', 'Documents', '/Documents'),
      createFolder('pictures', 'Pictures', '/Pictures'),
      createFolder('audio', 'Audio', '/Audio'),
      createFolder('applications', 'Applications', '/Applications'),
      createFolder('downloads', 'Downloads', '/Downloads'),
      createFolder('trash', 'Trash', '/Trash'),
    ],
    id: 'root',
    name: 'Home',
    path: '/',
    type: 'folder',
  }
}

function isVfsItem(value: unknown): value is VfsItem {
  if (!value || typeof value !== 'object') {
    return false
  }
  const item = value as Record<string, unknown>
  return (
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.path === 'string' &&
    typeof item.type === 'string'
  )
}

function normalizePath(path: string): string {
  if (!path || path === '/') {
    return '/'
  }
  return `/${path.split('/').filter(Boolean).join('/')}`
}

function splitFileName(name: string): { base: string; extension: string } {
  const dotIndex = name.lastIndexOf('.')
  if (dotIndex <= 0) {
    return { base: name, extension: '' }
  }
  return {
    base: name.slice(0, dotIndex),
    extension: name.slice(dotIndex),
  }
}

function findItem(root: VfsItem, path: string): VfsItem | null {
  const normalized = normalizePath(path)
  if (normalized === '/') {
    return root
  }

  const parts = normalized.split('/').filter(Boolean)
  let current: VfsItem | undefined = root
  for (const part of parts) {
    if (!current?.children) {
      return null
    }
    current = current.children.find(child => child.name.toLowerCase() === part.toLowerCase())
    if (!current) {
      return null
    }
  }
  return current
}

function persistRoot(root: VfsItem): void {
  localStorage.setItem(VFS_ROOT_KEY, JSON.stringify(root))
}

function notifyVfsChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(VFS_CHANGE_EVENT))
  }
}

function writeContent(contentId: string, content: string): void {
  localStorage.setItem(`${VFS_CONTENT_PREFIX}${contentId}`, content)
}

export function resetVfs(): void {
  localStorage.removeItem(VFS_ROOT_KEY)
  for (let index = localStorage.length - 1; index >= 0; index -= 1) {
    const key = localStorage.key(index)
    if (key?.startsWith(VFS_CONTENT_PREFIX)) {
      localStorage.removeItem(key)
    }
  }
  notifyVfsChange()
}

export function loadVfsRoot(): VfsItem {
  try {
    const stored = localStorage.getItem(VFS_ROOT_KEY)
    if (!stored) {
      const root = createSeedRoot()
      persistRoot(root)
      return cloneRoot(root)
    }
    const parsed = JSON.parse(stored)
    if (!isVfsItem(parsed)) {
      const root = createSeedRoot()
      persistRoot(root)
      return cloneRoot(root)
    }
    return cloneRoot(parsed)
  } catch {
    const root = createSeedRoot()
    persistRoot(root)
    return cloneRoot(root)
  }
}

export function getVfsItemByPath(path: string): VfsItem | null {
  return findItem(loadVfsRoot(), path)
}

export function getVfsFolderByPath(path: string): VfsItem | null {
  const item = getVfsItemByPath(path)
  return item?.type === 'folder' ? item : null
}

export function listVfsSidebarFolders(): VfsItem[] {
  return loadVfsRoot().children?.filter(item => item.type === 'folder') ?? []
}

export function readVfsTextFile(contentId?: string): string | null {
  if (!contentId) {
    return null
  }
  return localStorage.getItem(`${VFS_CONTENT_PREFIX}${contentId}`)
}

export function createVfsTextFile({
  content,
  folderPath,
  name,
  thumbnail,
  type,
}: CreateVfsTextFileInput): VfsItem {
  const root = loadVfsRoot()
  const normalizedFolderPath = normalizePath(folderPath)
  const folder = findItem(root, normalizedFolderPath)
  if (!folder || folder.type !== 'folder') {
    throw new Error(`VFS folder not found: ${folderPath}`)
  }

  const siblings = folder.children ?? []
  const existingNames = new Set(siblings.map(item => item.name.toLowerCase()))
  const { base, extension } = splitFileName(name)
  let fileName = name
  let suffix = 2
  while (existingNames.has(fileName.toLowerCase())) {
    fileName = `${base}-${suffix}${extension}`
    suffix += 1
  }

  const contentId = createId('content')
  const path = `${normalizedFolderPath}/${fileName}`
  const file: VfsItem = {
    contentId,
    id: createId('file'),
    modified: todayString(),
    name: fileName,
    path,
    size: new Blob([content]).size,
    thumbnail,
    type,
    url:
      type === 'image' && name.toLowerCase().endsWith('.svg')
        ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(content)}`
        : `vfs://${contentId}`,
  }

  folder.children = [file, ...siblings]
  writeContent(contentId, content)
  persistRoot(root)
  notifyVfsChange()
  return cloneRoot(file)
}
