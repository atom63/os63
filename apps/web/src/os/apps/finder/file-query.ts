import type { FileWords } from '@/os/files/file-words'
import { foldText, getSearchWords } from '@atom63/os63'
import { VFS_TRASH_ID } from '@/services/vfs'
import { type FileSystemItem, getFolderByPath } from './file-system'

/** Every file and folder under a place whose name has the words, in any order. */
export function searchFiles(query: string, path: string): FileSystemItem[] {
  const words = getSearchWords(query)
  if (words.length === 0) return []
  const found: FileSystemItem[] = []
  const visit = (items: readonly FileSystemItem[]) => {
    for (const item of items) {
      if (item.id === VFS_TRASH_ID) continue
      const name = foldText(item.name)
      if (words.every(word => name.includes(word))) found.push(item)
      visit(item.children ?? [])
    }
  }
  visit(getFolderByPath(path)?.children ?? [])
  return found
}

/** What a file is, in words: `WEBP image`, `Folder`. */
export function getFileKind(item: FileSystemItem): string {
  if (item.type === 'folder') return 'Folder'
  if (item.appId) return item.type === 'presentation' ? 'Presentation' : 'Application'
  const extension = /\.([a-z\d]+)$/i.exec(item.name)?.[1]?.toUpperCase()
  if (item.type === 'pdf') return 'PDF document'
  if (item.type === 'markdown') return 'Markdown document'
  if (item.type === 'unknown') return extension ? `${extension} file` : 'Document'
  return extension ? `${extension} ${item.type}` : item.type[0].toUpperCase() + item.type.slice(1)
}

/** `Dec 27, 2026` for a day the file system stores as `2026-12-27`. */
export function formatFileDate(day: string | undefined): string | null {
  const date = day ? new Date(`${day.slice(0, 10)}T00:00`) : null
  if (!date || Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
}

export const SORT_KEYS = ['name', 'modified', 'size', 'kind'] as const
export type SortKey = (typeof SORT_KEYS)[number]

export interface FileSort {
  isDescending: boolean
  key: SortKey
}

export const getSortLabels = (words: FileWords): Record<SortKey, string> => ({
  kind: 'Kind',
  modified: words.modified,
  name: 'Name',
  size: 'Size',
})

const byName = (a: FileSystemItem, b: FileSystemItem) =>
  a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })

const COMPARE: Record<SortKey, (a: FileSystemItem, b: FileSystemItem) => number> = {
  kind: (a, b) => getFileKind(a).localeCompare(getFileKind(b)),
  modified: (a, b) => (a.modified ?? '').localeCompare(b.modified ?? ''),
  name: byName,
  size: (a, b) => (a.size ?? -1) - (b.size ?? -1),
}

/** The files in the order the person chose. Without one they stay as the folder has them. */
export function sortFiles(
  items: readonly FileSystemItem[],
  sort: FileSort | null
): FileSystemItem[] {
  if (!sort) return [...items]
  const direction = sort.isDescending ? -1 : 1
  return [...items].sort((a, b) => direction * COMPARE[sort.key](a, b) || byName(a, b))
}

/** A press on a heading sorts by it, and another press turns the order around. */
export const getNextSort = (sort: FileSort | null, key: SortKey): FileSort =>
  sort?.key === key
    ? { isDescending: !sort.isDescending, key }
    : // The newest and the largest are what people look for.
      { isDescending: key === 'modified' || key === 'size', key }
