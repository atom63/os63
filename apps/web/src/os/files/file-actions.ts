import {
  canAddToVfsFolder,
  canChangeVfsItem,
  canMoveVfsItems,
  canPutBackVfsItem,
  copyVfsItems,
  createVfsFolder,
  deleteVfsItemsForever,
  emptyVfsTrash,
  getSystemFileById,
  getVfsItemById,
  getVfsMoveConflicts,
  isInVfsTrash,
  moveVfsItems,
  putBackVfsItems,
  redoVfsChange,
  renameVfsItem,
  trashVfsItems,
  undoVfsChange,
  VFS_TRASH_ID,
  type VfsItem,
  type VfsSnapshot,
} from '@/services/vfs'
import { useWindowManager } from '@atom63/os63/windowing/components'
import { platformCommands } from '@atom63/ui-react'
import type { AppCommand, AppMenuItem } from '@atom63/ui-react/desktop'
import { toast } from 'sonner'
import { create } from 'zustand'
import { getFileWords } from './file-words'

/** A question that has to be answered before files change, in the window it came from, or on the desktop. */
export type FileQuestion = { windowId: string | null } & (
  | { folderId: string; ids: readonly string[]; kind: 'conflict'; names: readonly string[] }
  | { ids: readonly string[]; kind: 'delete' }
  | { kind: 'empty-trash' }
)

interface FileActionsState {
  /** What Copy took, for the next Paste. */
  copiedIds: readonly string[]
  question: FileQuestion | null
}

export const useFileActions = create<FileActionsState>()(() => ({
  copiedIds: [],
  question: null,
}))

const ask = (question: FileQuestion) => useFileActions.setState({ question })

export const isSystemFile = (id: string) => getSystemFileById(id) !== undefined

/** A saved file, or one that comes with the system. */
export const findFile = (id: string): VfsItem | null =>
  getVfsItemById(id) ?? getSystemFileById(id) ?? null

const findFiles = (ids: readonly string[]) => ids.flatMap(id => findFile(id) ?? [])

/** Files change only when they can be saved. When the browser has no room, it says so. */
function attempt<Result>(change: () => Result, otherwise: Result): Result {
  try {
    return change()
  } catch {
    toast.error('There isn’t enough space to finish this.', {
      description: `Empty the ${getFileWords().trash} and try again. Your files have not changed.`,
    })
    return otherwise
  }
}

export const createFolder = (folderId: string): string | null =>
  attempt(() => createVfsFolder(folderId)?.id ?? null, null)

export function renameFile(id: string, name: string): void {
  const problem = attempt(() => renameVfsItem(id, name), null)
  if (problem === 'taken') {
    toast.error(`The name “${name.trim()}” is already taken.`, {
      description: 'Please choose a different name.',
    })
  }
  if (problem === 'invalid') {
    toast.error(`The name “${name.trim()}” can’t be used.`, {
      description: 'A name can’t contain “/” or “:”.',
    })
  }
}

/** Moves files, after asking when the folder already has files with their names. */
export function moveFiles(
  ids: readonly string[],
  folderId: string,
  windowId: string | null = null
): void {
  const names = getVfsMoveConflicts(ids, folderId)
  if (names.length > 0) ask({ folderId, ids, kind: 'conflict', names, windowId })
  else attempt(() => moveVfsItems(ids, folderId), [])
}

export function moveFilesAnyway(
  ids: readonly string[],
  folderId: string,
  onConflict: 'keep-both' | 'replace'
): void {
  attempt(() => moveVfsItems(ids, folderId, onConflict), [])
}

export const copyFiles = (
  ids: readonly string[],
  folderId: string,
  kind: 'Copy' | 'Duplicate' = 'Copy'
): string[] => attempt(() => copyVfsItems(findFiles(ids), folderId, kind), []).map(({ id }) => id)

export const deleteFilesForever = (ids: readonly string[]) =>
  attempt(() => deleteVfsItemsForever(ids), undefined)

export const emptyTrash = () => attempt(emptyVfsTrash, undefined)

function open(appId: string, props: Record<string, unknown>): void {
  const { focusWindow, launchApp } = useWindowManager.getState()
  const window = launchApp(appId, props)
  // The press that opened it brings its own window to the front first.
  if (window) requestAnimationFrame(() => focusWindow(window.id))
}

/** Opens a file in the app for its kind, and a folder in a Finder window of its own. */
export function openFile(item: VfsItem): void {
  const { name: title, type, url } = item
  if (type === 'folder') open('finder', { path: item.path })
  else if (item.appId && !url) open(item.appId, {})
  else if (!url) return
  else if (type === 'pdf') open('preview', { src: url, title })
  else if (type === 'image') open('preview', { images: [url], initialIndex: 0, title })
  else if (type === 'markdown') open('preview', { markdownUrl: url, title })
  else if (type === 'presentation') open('slides', { slug: url.replace('slides://', ''), title })
}

const canOpen = (item: VfsItem) =>
  item.type === 'folder' ||
  item.appId !== undefined ||
  (item.url !== undefined && ['image', 'markdown', 'pdf', 'presentation'].includes(item.type))

export interface FileCommandContext {
  /** What Copy took, from here or anywhere else. */
  copiedIds: readonly string[]
  /** The folder on show, for what is new here. None for a place that is not a real folder. */
  folderId: string | null
  /** The files that are selected. */
  items: readonly VfsItem[]
  onOpen: (items: readonly VfsItem[]) => void
  onRename: (id: string) => void
  /** Files that a command just made. */
  onSelect: (ids: readonly string[]) => void
  snapshot: VfsSnapshot
  /** The window the commands are in. None on the desktop. */
  windowId?: string | null
}

/** Every command on files, for the menu bar, its shortcuts and the context menus alike. */
export function getFileCommands({
  copiedIds,
  folderId,
  items,
  onOpen,
  onRename,
  onSelect,
  snapshot,
  windowId = null,
}: FileCommandContext) {
  const words = getFileWords()
  const ids = items.map(item => item.id)
  const canAdd = folderId !== null && canAddToVfsFolder(folderId)
  const canChange = ids.length > 0 && ids.every(canChangeVfsItem)
  const isInTrash = ids.length > 0 && ids.every(isInVfsTrash)
  // App shortcuts and the like are not files that can be copied.
  const canCopy = ids.length > 0 && ids.every(id => canChangeVfsItem(id) || isSystemFile(id))
  const copied = findFiles(copiedIds)

  const newFolder: AppCommand = {
    disabled: !canAdd,
    id: 'new-folder',
    keys: platformCommands.newFolder,
    label: words.newFolder,
    run: () => {
      const id = folderId && createFolder(folderId)
      if (!id) return
      onSelect([id])
      onRename(id)
    },
  }
  const openItems: AppCommand = {
    disabled: !items.some(canOpen),
    id: 'open',
    keys: platformCommands.open,
    label: 'Open',
    run: () => onOpen(items),
  }
  const rename: AppCommand = {
    disabled: !canChange || ids.length !== 1,
    id: 'rename',
    keys: platformCommands.rename,
    label: 'Rename',
    run: () => onRename(ids[0]),
  }
  const duplicate: AppCommand = {
    disabled: !canAdd || !canCopy,
    id: 'duplicate',
    keys: 'Mod+D',
    label: 'Duplicate',
    run: () => {
      if (folderId) onSelect(copyFiles(ids, folderId, 'Duplicate'))
    },
  }
  const trash: AppCommand = isInTrash
    ? {
        disabled: !ids.some(canPutBackVfsItem),
        id: 'put-back',
        keys: platformCommands.delete,
        label: words.putBack,
        run: () => attempt(() => putBackVfsItems(ids), []),
      }
    : {
        disabled: !canChange,
        id: 'trash',
        keys: platformCommands.delete,
        label: words.trashItems,
        run: () => attempt(() => trashVfsItems(ids), []),
      }
  const deleteForever: AppCommand = {
    disabled: !isInTrash,
    id: 'delete-forever',
    label: words.deleteForever,
    run: () => ask({ ids, kind: 'delete', windowId }),
  }
  const emptyTheTrash: AppCommand = {
    disabled: !getVfsItemById(VFS_TRASH_ID)?.children?.length,
    id: 'empty-trash',
    label: `${words.emptyTrash}…`,
    run: () => ask({ kind: 'empty-trash', windowId }),
  }
  // A step keeps the name it was saved with.
  const name = (label: string) => label.replace(/ to Trash$/, ` to ${words.trash}`)
  const undo: AppCommand = {
    disabled: snapshot.undoLabel === null,
    id: 'undo',
    keys: platformCommands.undo,
    label: snapshot.undoLabel === null ? 'Undo' : `Undo ${name(snapshot.undoLabel)}`,
    run: () => attempt(undoVfsChange, false),
  }
  const redo: AppCommand = {
    disabled: snapshot.redoLabel === null,
    id: 'redo',
    keys: platformCommands.redo,
    label: snapshot.redoLabel === null ? 'Redo' : `Redo ${name(snapshot.redoLabel)}`,
    run: () => attempt(redoVfsChange, false),
  }
  const copy: AppCommand = {
    disabled: !canCopy,
    id: 'copy',
    keys: platformCommands.copy,
    label: 'Copy',
    run: () => useFileActions.setState({ copiedIds: ids }),
  }
  const paste: AppCommand = {
    disabled: !canAdd || copied.length === 0,
    id: 'paste',
    keys: platformCommands.paste,
    label: copied.length > 1 ? `Paste ${copied.length} Items` : 'Paste',
    run: () => {
      if (folderId) onSelect(copyFiles(copiedIds, folderId))
    },
  }
  const moveHere: AppCommand = {
    disabled: !canAdd || !folderId || !canMoveVfsItems(copiedIds, folderId),
    id: 'move-here',
    keys: 'Alt+Mod+V',
    label: copied.length > 1 ? words.moveManyHere : words.moveHere,
    run: () => {
      if (folderId) moveFiles(copiedIds, folderId, windowId)
    },
  }

  return {
    copy,
    deleteForever,
    duplicate,
    emptyTrash: emptyTheTrash,
    moveHere,
    newFolder,
    open: openItems,
    paste,
    redo,
    rename,
    trash,
    undo,
  }
}

export type FileCommands = ReturnType<typeof getFileCommands>

/** The rows for the context menu of files, with what an app adds after Open. */
export const getFileContextMenu = (
  commands: FileCommands,
  extra: readonly AppMenuItem[] = []
): AppMenuItem[] =>
  commands.trash.id === 'put-back'
    ? [
        commands.trash,
        commands.deleteForever,
        commands.emptyTrash,
        ...(extra.length > 0 ? ['separator' as const, ...extra] : []),
      ]
    : [
        commands.open,
        'separator',
        commands.trash,
        'separator',
        ...extra,
        commands.rename,
        commands.duplicate,
        commands.copy,
      ]

/** The rows for the context menu beside the files. */
export const getFolderContextMenu = (
  commands: FileCommands,
  folderId: string | null
): AppMenuItem[] =>
  folderId === VFS_TRASH_ID ? [commands.emptyTrash] : [commands.newFolder, commands.paste]

/** Finder's Edit menu. */
export const getEditMenuItems = (commands: FileCommands): AppMenuItem[] => [
  commands.undo,
  commands.redo,
  'separator',
  // Files are not cut on a Mac: Copy, then Move Item Here.
  { id: 'cut', keys: platformCommands.cut, label: 'Cut' },
  commands.copy,
  commands.paste,
  commands.moveHere,
]
