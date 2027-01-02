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

/** In CSS pixels. Of a PDF, the size of a page, and how many there are. */
export interface FileDimensions {
  height: number
  pages?: number
  width: number
}

export interface VfsItem {
  appId?: string
  children?: VfsItem[]
  contentId?: string
  /** How large a file that comes with the system is, so its place is right before it has loaded. */
  dimensions?: FileDimensions
  icon?: string
  id: string
  modified?: string
  name: string
  path: string
  size?: number
  thumbnail?: string
  /** Where an item in the Trash came from, so it can be put back. */
  trashedFrom?: { folderId: string; name: string }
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

export const VFS_ROOT_ID = 'root'
export const VFS_DESKTOP_ID = 'desktop'
export const VFS_TRASH_ID = 'trash'

function createFolder(id: string, name: string, path: string): VfsItem {
  return { children: [], id, name, path, type: 'folder' }
}

function createSystemFolders(): VfsItem[] {
  return [
    createFolder(VFS_DESKTOP_ID, 'Desktop', '/Desktop'),
    createFolder('documents', 'Documents', '/Documents'),
    createFolder('pictures', 'Pictures', '/Pictures'),
    createFolder('audio', 'Audio', '/Audio'),
    createFolder('applications', 'Applications', '/Applications'),
    createFolder('downloads', 'Downloads', '/Downloads'),
    createFolder(VFS_TRASH_ID, 'Trash', '/Trash'),
  ]
}

const SYSTEM_IDS = new Set([VFS_ROOT_ID, ...createSystemFolders().map(folder => folder.id)])

// Files that come with the system. Finder adds them when the folder is read; they are never saved,
// so the files people have in Documents and Pictures stay as they are.
const systemDocuments: VfsItem[] = [
  {
    dimensions: { height: 792, pages: 3, width: 611.84 },
    id: 'system-document-short-tour',
    modified: '2026-12-28',
    name: 'A Short Tour.pdf',
    path: '/Documents/A Short Tour.pdf',
    type: 'pdf',
    url: '/finder/documents/os63-short-tour.pdf',
  },
  {
    id: 'system-document-welcome',
    modified: '2026-12-29',
    name: 'Welcome.md',
    path: '/Documents/Welcome.md',
    type: 'markdown',
    url: '/finder/documents/hello-world.md',
  },
]

const systemPictures: VfsItem[] = [
  { id: 'daybreak-light', name: 'Daybreak Light.webp', file: 'atom63-daybreak-light.webp' },
  { id: 'daybreak-dark', name: 'Daybreak Dark.webp', file: 'atom63-daybreak-dark.webp' },
].map(({ id, name, file }) => ({
  dimensions: { height: 2400, width: 3840 },
  id: `system-picture-${id}`,
  modified: '2026-12-27',
  name,
  path: `/Pictures/${name}`,
  thumbnail: `/wallpaper/abstract/${file}`,
  type: 'image',
  url: `/wallpaper/abstract/${file}`,
}))

/** The files that come with a folder and cannot be changed, only copied. */
export function getSystemFiles(folderPath: string): readonly VfsItem[] {
  if (folderPath === '/Documents') return systemDocuments
  return folderPath === '/Pictures' ? systemPictures : []
}

export const getSystemFileById = (id: string): VfsItem | undefined =>
  [...systemDocuments, ...systemPictures].find(file => file.id === id)

/** The size of a file that comes with the system, also where a copy of it is opened. */
export const getSystemFileDimensions = (url: string): FileDimensions | undefined =>
  [...systemDocuments, ...systemPictures].find(file => file.url === url)?.dimensions

function createSeedRoot(): VfsItem {
  return {
    children: createSystemFolders(),
    id: VFS_ROOT_ID,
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

/** A name in two parts, the way a rename selects it: `photo` and `.png`. */
export function splitFileName(name: string): { base: string; extension: string } {
  const dotIndex = name.lastIndexOf('.')
  if (dotIndex <= 0) {
    return { base: name, extension: '' }
  }
  return {
    base: name.slice(0, dotIndex),
    extension: name.slice(dotIndex),
  }
}

const isSameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

function findItem(root: VfsItem, path: string): VfsItem | null {
  const parts = normalizePath(path).split('/').filter(Boolean)
  let current: VfsItem | undefined = root
  for (const part of parts) {
    current = current.children?.find(child => isSameName(child.name, part))
    if (!current) {
      return null
    }
  }
  return current
}

interface Located {
  item: VfsItem
  /** Null for the root. */
  parent: VfsItem | null
}

function locate(folder: VfsItem, id: string, parent: VfsItem | null = null): Located | null {
  if (folder.id === id) return { item: folder, parent }
  for (const child of folder.children ?? []) {
    const found = locate(child, id, folder)
    if (found) return found
  }
  return null
}

function locateFolder(root: VfsItem, id: string): VfsItem | null {
  const item = locate(root, id)?.item
  return item?.type === 'folder' ? item : null
}

const contains = (folder: VfsItem, id: string) => locate(folder, id) !== null

/** Writes the paths of an item, and of everything in it, for the folder it is in now. */
function setPath(item: VfsItem, folderPath: string): void {
  item.path = `${folderPath === '/' ? '' : folderPath}/${item.name}`
  for (const child of item.children ?? []) setPath(child, item.path)
}

// Reading
//
// Everyone reads one shared tree, which is replaced, never changed, when a file changes. It is
// parsed again only when the saved text differs, so another tab's changes are read too.

export interface VfsSnapshot {
  /** What Redo would do again, such as `Move of “Plan”`. */
  redoLabel: string | null
  root: VfsItem
  undoLabel: string | null
}

function parseRoot(raw: string | null): VfsItem {
  if (raw === null) return createSeedRoot()
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isVfsItem(parsed)) return createSeedRoot()
    const children = parsed.children ?? []
    const missing = createSystemFolders().filter(
      folder => !children.some(child => child.id === folder.id)
    )
    return missing.length > 0 ? { ...parsed, children: [...children, ...missing] } : parsed
  } catch {
    return createSeedRoot()
  }
}

function readRaw(): string | null {
  try {
    return localStorage.getItem(VFS_ROOT_KEY)
  } catch {
    // Storage disabled: the folders are there and empty.
    return null
  }
}

interface HistoryEntry {
  changes: Change[]
  label: string
}

let undoStack: readonly HistoryEntry[] = []
let redoStack: readonly HistoryEntry[] = []
let cache: { raw: string | null; snapshot: VfsSnapshot } | null = null

/** The files, and what can be undone. The same object until something changes. */
export function getVfsSnapshot(): VfsSnapshot {
  const raw = readRaw()
  const undoLabel = undoStack.at(-1)?.label ?? null
  const redoLabel = redoStack.at(-1)?.label ?? null
  if (cache?.raw === raw) {
    const { snapshot } = cache
    if (snapshot.undoLabel === undoLabel && snapshot.redoLabel === redoLabel) return snapshot
  }
  const root = cache?.raw === raw ? cache.snapshot.root : parseRoot(raw)
  cache = { raw, snapshot: { redoLabel, root, undoLabel } }
  return cache.snapshot
}

function notifyVfsChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(VFS_CHANGE_EVENT))
  }
}

export function subscribeVfs(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === VFS_ROOT_KEY || event.key === null) listener()
  }
  window.addEventListener(VFS_CHANGE_EVENT, listener)
  window.addEventListener('storage', onStorage)
  return () => {
    window.removeEventListener(VFS_CHANGE_EVENT, listener)
    window.removeEventListener('storage', onStorage)
  }
}

export function resetVfs(): void {
  localStorage.removeItem(VFS_ROOT_KEY)
  for (let index = localStorage.length - 1; index >= 0; index -= 1) {
    const key = localStorage.key(index)
    if (key?.startsWith(VFS_CONTENT_PREFIX)) {
      localStorage.removeItem(key)
    }
  }
  undoStack = []
  redoStack = []
  notifyVfsChange()
}

export function loadVfsRoot(): VfsItem {
  return getVfsSnapshot().root
}

export function getVfsItemByPath(path: string): VfsItem | null {
  return findItem(loadVfsRoot(), path)
}

export function getVfsItemById(id: string): VfsItem | null {
  return locate(loadVfsRoot(), id)?.item ?? null
}

export function getVfsFolderByPath(path: string): VfsItem | null {
  const item = getVfsItemByPath(path)
  return item?.type === 'folder' ? item : null
}

/** The folders of the system, which are the places in the sidebar. */
export function listVfsSidebarFolders(): VfsItem[] {
  return loadVfsRoot().children?.filter(item => SYSTEM_IDS.has(item.id)) ?? []
}

export function readVfsTextFile(contentId?: string): string | null {
  if (!contentId) {
    return null
  }
  return localStorage.getItem(`${VFS_CONTENT_PREFIX}${contentId}`)
}

/** Whether an item can be renamed, moved and put in the Trash. Folders of the system stay. */
export function canChangeVfsItem(id: string): boolean {
  return !SYSTEM_IDS.has(id) && getVfsItemById(id) !== null
}

export function isInVfsTrash(id: string): boolean {
  const trash = getVfsItemById(VFS_TRASH_ID)
  return id !== VFS_TRASH_ID && trash !== null && contains(trash, id)
}

// Changing

function writeContent(contentId: string, content: string): void {
  localStorage.setItem(`${VFS_CONTENT_PREFIX}${contentId}`, content)
}

const removeContent = (contentId: string) =>
  localStorage.removeItem(`${VFS_CONTENT_PREFIX}${contentId}`)

function getContentIds(item: VfsItem): string[] {
  const inside = (item.children ?? []).flatMap(getContentIds)
  return item.contentId ? [item.contentId, ...inside] : inside
}

/** A copy of the tree to change and then save. */
const editRoot = () => structuredClone(loadVfsRoot())

/** Throws when the browser has no room left, and then nothing has changed. */
function saveRoot(root: VfsItem): void {
  localStorage.setItem(VFS_ROOT_KEY, JSON.stringify(root))
}

function getNames(folder: VfsItem, exceptId?: string): string[] {
  const saved = (folder.children ?? []).filter(child => child.id !== exceptId)
  return [...saved, ...getSystemFiles(folder.path)].map(item => item.name)
}

const isTaken = (names: readonly string[], name: string) =>
  names.some(taken => isSameName(taken, name))

/** The name, or the first of `name 2`, `name 3` that is free. */
function getFreeName(names: readonly string[], name: string, isFolder: boolean): string {
  const { base, extension } = isFolder ? { base: name, extension: '' } : splitFileName(name)
  let free = name
  for (let number = 2; isTaken(names, free); number += 1) free = `${base} ${number}${extension}`
  return free
}

/** The name, or the first of `name copy`, `name copy 2` that is free. */
function getCopyName(names: readonly string[], name: string, isFolder: boolean): string {
  if (!isTaken(names, name)) return name
  const { base, extension } = isFolder ? { base: name, extension: '' } : splitFileName(name)
  const original = base.replace(/ copy( \d+)?$/, '')
  return getFreeName(names, `${original} copy${extension}`, isFolder)
}

export interface VfsPlacement {
  folderId: string
  /** Its place among the files of the folder. At the front when there is none. */
  index?: number
  name: string
  trashedFrom?: VfsItem['trashedFrom']
}

/** One item going from one place, or name, to another. Undo is the same change backwards. */
interface Change {
  after: VfsPlacement
  before: VfsPlacement
  id: string
}

/** Puts an item where it should go. False when it, or the folder, is no longer there. */
function place(root: VfsItem, id: string, to: VfsPlacement): boolean {
  const found = locate(root, id)
  const folder = locateFolder(root, to.folderId)
  if (!found?.parent || !folder || contains(found.item, folder.id)) return false
  const { item, parent } = found
  item.name = getFreeName(getNames(folder, id), to.name, item.type === 'folder')
  if (to.trashedFrom) item.trashedFrom = to.trashedFrom
  else delete item.trashedFrom
  if (parent.id !== folder.id) {
    parent.children = parent.children?.filter(child => child.id !== id)
    const children = [...(folder.children ?? [])]
    children.splice(to.index ?? 0, 0, item)
    folder.children = children
  }
  setPath(item, folder.path)
  return true
}

function getPlacement(root: VfsItem, id: string): VfsPlacement | null {
  const found = locate(root, id)
  if (!found?.parent) return null
  const { name, trashedFrom } = found.item
  const index = found.parent.children?.indexOf(found.item)
  return { folderId: found.parent.id, index, name, trashedFrom }
}

/** Makes changes one after another on a copy of the tree, and saves them as one step to undo. */
function change(
  label: string,
  run: (move: (id: string, to: VfsPlacement) => void, root: VfsItem) => void
): string[] {
  const root = editRoot()
  const changes: Change[] = []
  run((id, to) => {
    const before = getPlacement(root, id)
    if (!before || SYSTEM_IDS.has(id) || !place(root, id, to)) return
    const after = getPlacement(root, id)
    if (!after) return
    changes.push({ after, before, id })
  }, root)
  if (changes.length === 0) return []
  saveRoot(root)
  remember({ changes, label })
  notifyVfsChange()
  return changes.map(({ id }) => id)
}

const describe = (items: readonly { name: string }[]) =>
  items.length === 1 ? `“${items[0].name}”` : `${items.length} Items`

const MAX_UNDO = 50

function remember(entry: HistoryEntry): void {
  undoStack = [...undoStack, entry].slice(-MAX_UNDO)
  redoStack = []
}

/** Forgets the steps that can no longer be taken, once files are deleted for good. */
function pruneHistory(root: VfsItem): void {
  const prune = (stack: readonly HistoryEntry[], goal: 'after' | 'before') =>
    stack.flatMap(entry => {
      const changes = entry.changes.filter(
        step => locate(root, step.id) && locateFolder(root, step[goal].folderId)
      )
      return changes.length > 0 ? [{ ...entry, changes }] : []
    })
  undoStack = prune(undoStack, 'before')
  redoStack = prune(redoStack, 'after')
}

/** Undoes or redoes one step. A step whose files are all gone is passed over. */
function step(direction: 'redo' | 'undo'): boolean {
  const isUndo = direction === 'undo'
  let stack = isUndo ? undoStack : redoStack
  for (let entry = stack.at(-1); entry; entry = stack.at(-1)) {
    stack = stack.slice(0, -1)
    const root = editRoot()
    const changes = isUndo ? [...entry.changes].reverse() : entry.changes
    const placed = changes.filter(({ after, before, id }) =>
      place(root, id, isUndo ? before : after)
    )
    if (placed.length > 0) {
      saveRoot(root)
      if (isUndo) redoStack = [...redoStack, entry]
      else undoStack = [...undoStack, entry]
    }
    if (isUndo) undoStack = stack
    else redoStack = stack
    if (placed.length > 0) {
      notifyVfsChange()
      return true
    }
  }
  notifyVfsChange()
  return false
}

export const undoVfsChange = () => step('undo')
export const redoVfsChange = () => step('redo')

/**
 * Adds new items to a folder. Undoing it moves them to the Trash, as a Mac does, so what was put
 * in a new folder since is never lost.
 */
function add(items: VfsItem[], folderId: string, label: string): VfsItem[] {
  const root = editRoot()
  const folder = locateFolder(root, folderId)
  if (!folder || items.length === 0) return []
  folder.children = [...items, ...(folder.children ?? [])]
  for (const item of items) setPath(item, folder.path)
  saveRoot(root)
  remember({
    changes: items.map(({ id, name }, index) => ({
      after: { folderId, index, name },
      before: { folderId: VFS_TRASH_ID, name, trashedFrom: { folderId, name } },
      id,
    })),
    label,
  })
  notifyVfsChange()
  return items
}

/** Where every file and folder of the person is, by its id. */
export function getVfsPlacements(): Map<string, VfsPlacement> {
  const placements = new Map<string, VfsPlacement>()
  const visit = (folder: VfsItem) => {
    for (const [index, item] of (folder.children ?? []).entries()) {
      const { id, name, trashedFrom } = item
      if (!SYSTEM_IDS.has(id)) placements.set(id, { folderId: folder.id, index, name, trashedFrom })
      visit(item)
    }
  }
  visit(loadVfsRoot())
  return placements
}

/** Puts items back where they were. What was nowhere goes to the Trash, as when a new folder is undone. */
export function restoreVfsPlacements(
  placements: ReadonlyMap<string, VfsPlacement | undefined>
): void {
  change('Put Back', (move, root) => {
    const known = [...placements].filter(([id]) => getPlacement(root, id))
    for (const [id, before] of known) {
      const { folderId, name } = getPlacement(root, id) as VfsPlacement
      const trashed = { folderId: VFS_TRASH_ID, name, trashedFrom: { folderId, name } }
      // Under its id at first: another that goes back may still have the name it had.
      move(id, before ? { ...before, name: id } : trashed)
    }
    for (const [id, before] of known) if (before) move(id, before)
  })
}

/** Whether files can be put in a folder: any folder but the Trash and those in it. */
export function canAddToVfsFolder(folderId: string): boolean {
  const folder = getVfsItemById(folderId)
  return folder?.type === 'folder' && folderId !== VFS_TRASH_ID && !isInVfsTrash(folderId)
}

export function createVfsFolder(folderId: string): VfsItem | null {
  const folder = getVfsItemById(folderId)
  if (!folder || !canAddToVfsFolder(folderId)) return null
  const item = createFolder(
    createId('folder'),
    getFreeName(getNames(folder), 'untitled folder', true),
    ''
  )
  item.modified = todayString()
  return add([item], folderId, 'New Folder')[0] ?? null
}

export type RenameProblem = 'invalid' | 'taken'

/** Gives an item a name, or says why it cannot have it. An empty name keeps the old one. */
export function renameVfsItem(id: string, name: string): RenameProblem | null {
  const newName = name.trim()
  const found = locate(loadVfsRoot(), id)
  if (!found?.parent || !newName || newName === found.item.name) return null
  // Paths are made of names, so a name cannot hold their separator.
  if (/[/:]/.test(newName)) return 'invalid'
  if (isTaken(getNames(found.parent, id), newName)) return 'taken'
  const { id: folderId } = found.parent
  const { trashedFrom } = found.item
  change('Rename', move => move(id, { folderId, name: newName, trashedFrom }))
  return null
}

/** The items that a move would change: not those already there, or a folder into itself. */
function getMovable(ids: Iterable<string>, folderId: string): VfsItem[] {
  // In the Trash, files keep the place they came from, so they are not sorted into its folders.
  if (isInVfsTrash(folderId)) return []
  const root = loadVfsRoot()
  return [...ids].flatMap(id => {
    const found = locate(root, id)
    if (!found?.parent || SYSTEM_IDS.has(id)) return []
    if (found.parent.id === folderId || contains(found.item, folderId)) return []
    return [found.item]
  })
}

/** Whether any of the items would go into the folder. */
export const canMoveVfsItems = (ids: Iterable<string>, folderId: string) =>
  getMovable(ids, folderId).length > 0

/** The names that the folder already has, which a move asks about first. */
export function getVfsMoveConflicts(ids: Iterable<string>, folderId: string): string[] {
  const folder = getVfsItemById(folderId)
  if (!folder || folderId === VFS_TRASH_ID) return []
  const names = getNames(folder)
  return getMovable(ids, folderId)
    .map(item => item.name)
    .filter(name => isTaken(names, name))
}

/**
 * Moves items to a folder, as one step to undo. An item whose name is taken gets a number after
 * its own, or with `replace` the one there goes to the Trash.
 */
export function moveVfsItems(
  ids: Iterable<string>,
  folderId: string,
  onConflict: 'keep-both' | 'replace' = 'keep-both'
): string[] {
  if (folderId === VFS_TRASH_ID) return trashVfsItems(ids)
  const items = getMovable(ids, folderId)
  return change(`Move of ${describe(items)}`, (move, root) => {
    for (const { id, name } of items) {
      const there = locateFolder(root, folderId)?.children?.find(child =>
        isSameName(child.name, name)
      )
      // A folder cannot be replaced by something that is inside it.
      if (onConflict === 'replace' && there && !contains(there, id)) toTrash(move, root, there.id)
      move(id, { folderId, name })
    }
  })
}

function toTrash(move: (id: string, to: VfsPlacement) => void, root: VfsItem, id: string): void {
  const from = getPlacement(root, id)
  if (!from) return
  const { folderId, name } = from
  move(id, { folderId: VFS_TRASH_ID, name, trashedFrom: { folderId, name } })
}

export function trashVfsItems(ids: Iterable<string>): string[] {
  const items = getMovable(ids, VFS_TRASH_ID).filter(item => !isInVfsTrash(item.id))
  return change(`Move of ${describe(items)} to Trash`, (move, root) => {
    for (const { id } of items) toTrash(move, root, id)
  })
}

/** Whether the folder an item in the Trash came from is still there. */
export function canPutBackVfsItem(id: string): boolean {
  const from = getVfsItemById(id)?.trashedFrom
  return from !== undefined && canAddToVfsFolder(from.folderId)
}

export function putBackVfsItems(ids: Iterable<string>): string[] {
  const items = [...ids]
    .filter(canPutBackVfsItem)
    .flatMap(id => locate(loadVfsRoot(), id)?.item ?? [])
  return change(`Put Back of ${describe(items)}`, (move, root) => {
    for (const { id } of items) {
      const from = locate(root, id)?.item.trashedFrom
      if (from) move(id, from)
    }
  })
}

/** Removes items in the Trash, and what they hold, for good. This cannot be undone. */
export function deleteVfsItemsForever(ids: Iterable<string>): void {
  const root = editRoot()
  const contentIds: string[] = []
  const doomed = [...ids].filter(isInVfsTrash)
  for (const id of doomed) {
    const found = locate(root, id)
    if (!found?.parent) continue
    contentIds.push(...getContentIds(found.item))
    found.parent.children = found.parent.children?.filter(child => child.id !== id)
  }
  if (doomed.length === 0) return
  saveRoot(root)
  for (const contentId of contentIds) removeContent(contentId)
  pruneHistory(root)
  notifyVfsChange()
}

export function emptyVfsTrash(): void {
  deleteVfsItemsForever((getVfsItemById(VFS_TRASH_ID)?.children ?? []).map(item => item.id))
}

/** Copies an item with everything in it, contents included, and notes the contents it wrote. */
function copyItem(item: VfsItem, written: string[]): VfsItem {
  const { trashedFrom: _trashedFrom, ...copy } = item
  copy.id = createId(item.type === 'folder' ? 'folder' : 'file')
  if (item.children) copy.children = item.children.map(child => copyItem(child, written))
  const content = readVfsTextFile(item.contentId)
  if (item.contentId && content !== null) {
    copy.contentId = createId('content')
    if (item.url === `vfs://${item.contentId}`) copy.url = `vfs://${copy.contentId}`
    writeContent(copy.contentId, content)
    written.push(copy.contentId)
  }
  return copy
}

/** Copies files, those of the system included, to a folder. */
export function copyVfsItems(
  items: readonly VfsItem[],
  folderId: string,
  kind: 'Copy' | 'Duplicate' = 'Copy'
): VfsItem[] {
  const folder = getVfsItemById(folderId)
  if (!folder || !canAddToVfsFolder(folderId)) return []
  const names = getNames(folder)
  const copyable = items.filter(item => !SYSTEM_IDS.has(item.id))
  const copies: VfsItem[] = []
  const written: string[] = []
  try {
    for (const item of copyable) {
      const copy = copyItem(item, written)
      copy.name = getCopyName(names, item.name, item.type === 'folder')
      names.push(copy.name)
      copies.push(copy)
    }
    return add(copies, folderId, `${kind} of ${describe(copyable)}`)
  } catch (error) {
    // No room left. The contents already written would never be read.
    for (const contentId of written) removeContent(contentId)
    throw error
  }
}

/** Saves a file from an app. It is not a step in Finder, so Undo there leaves it alone. */
export function createVfsTextFile({
  content,
  folderPath,
  name,
  thumbnail,
  type,
}: CreateVfsTextFileInput): VfsItem {
  const root = editRoot()
  const normalizedFolderPath = normalizePath(folderPath)
  const folder = findItem(root, normalizedFolderPath)
  if (!folder || folder.type !== 'folder') {
    throw new Error(`VFS folder not found: ${folderPath}`)
  }

  const { base, extension } = splitFileName(name)
  const names = getNames(folder)
  let fileName = name
  for (let suffix = 2; isTaken(names, fileName); suffix += 1) {
    fileName = `${base}-${suffix}${extension}`
  }

  const contentId = createId('content')
  const file: VfsItem = {
    contentId,
    id: createId('file'),
    modified: todayString(),
    name: fileName,
    path: `${normalizedFolderPath}/${fileName}`,
    size: new Blob([content]).size,
    thumbnail,
    type,
    url:
      type === 'image' && name.toLowerCase().endsWith('.svg')
        ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(content)}`
        : `vfs://${contentId}`,
  }

  folder.children = [file, ...(folder.children ?? [])]
  writeContent(contentId, content)
  saveRoot(root)
  notifyVfsChange()
  return file
}
