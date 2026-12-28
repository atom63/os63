import { createVfsTextFile, resetVfs, trashVfsItems } from '@/services/vfs'
import { beforeEach, describe, expect, it } from 'vitest'
import { formatFileDate, getFileKind, getNextSort, searchFiles, sortFiles } from './file-query'
import type { FileSystemItem } from './file-system'

const add = (name: string, folderPath = '/Documents') =>
  createVfsTextFile({ content: 'x', folderPath, name, type: 'document' })

const names = (items: readonly FileSystemItem[]) => items.map(item => item.name)

describe('Finder search', () => {
  beforeEach(() => {
    localStorage.clear()
    resetVfs()
  })

  it('finds names in every folder below, whatever their case, accents and word order', () => {
    add('Résumé draft.txt')
    add('draft notes.txt', '/Downloads')
    expect(names(searchFiles('DRAFT', '/'))).toEqual(['Résumé draft.txt', 'draft notes.txt'])
    expect(names(searchFiles('draft resume', '/'))).toEqual(['Résumé draft.txt'])
    expect(names(searchFiles('draft', '/Downloads'))).toEqual(['draft notes.txt'])
    expect(searchFiles('   ', '/')).toEqual([])
  })

  it('finds the pictures of the system, and nothing that is in the Trash', () => {
    expect(names(searchFiles('daybreak', '/'))).toHaveLength(2)
    const file = add('gone.txt')
    if (file) trashVfsItems([file.id])
    expect(searchFiles('gone', '/')).toEqual([])
    expect(names(searchFiles('gone', '/Trash'))).toEqual(['gone.txt'])
  })
})

describe('Finder order', () => {
  const items: FileSystemItem[] = [
    { id: 'b', modified: '2026-12-01', name: 'b 10.png', path: '/b', size: 5, type: 'image' },
    { id: 'a', modified: '2026-12-03', name: 'b 9.png', path: '/a', size: 9, type: 'image' },
    { id: 'c', name: 'A', path: '/c', type: 'folder' },
  ]

  it('sorts by a heading, turns around, and leaves the folder as it is without one', () => {
    expect(names(sortFiles(items, null))).toEqual(names(items))
    const byName = getNextSort(null, 'name')
    expect(names(sortFiles(items, byName))).toEqual(['A', 'b 9.png', 'b 10.png'])
    expect(names(sortFiles(items, getNextSort(byName, 'name')))).toEqual([
      'b 10.png',
      'b 9.png',
      'A',
    ])
    expect(names(sortFiles(items, getNextSort(byName, 'modified')))[0]).toBe('b 9.png')
    expect(names(sortFiles(items, getNextSort(null, 'size')))[0]).toBe('b 9.png')
  })

  it('names the kind and the day of a file', () => {
    expect(items.map(getFileKind)).toEqual(['PNG image', 'PNG image', 'Folder'])
    expect(formatFileDate('2026-12-27')).toBe('Dec 27, 2026')
    expect(formatFileDate(undefined)).toBeNull()
  })
})
