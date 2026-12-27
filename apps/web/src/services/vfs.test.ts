import { beforeEach, describe, expect, it } from 'vitest'
import {
  createVfsTextFile,
  getVfsFolderByPath,
  getVfsItemByPath,
  listVfsSidebarFolders,
  loadVfsRoot,
  readVfsTextFile,
  resetVfs,
} from './vfs'

describe('OS63 VFS', () => {
  beforeEach(() => {
    localStorage.clear()
    resetVfs()
  })

  it('seeds first-party folders for system and creative apps', () => {
    const root = loadVfsRoot()

    expect(root.children?.map(item => item.path)).toEqual([
      '/Desktop',
      '/Documents',
      '/Pictures',
      '/Audio',
      '/Applications',
      '/Downloads',
      '/Trash',
    ])
    expect(listVfsSidebarFolders().map(item => item.name)).toContain('Audio')
  })

  it('creates text-backed files and returns them from their parent folder', () => {
    const file = createVfsTextFile({
      content: '<svg />',
      folderPath: '/Pictures',
      name: 'sketch-export.svg',
      type: 'image',
    })

    expect(file.path).toBe('/Pictures/sketch-export.svg')
    expect(file.size).toBe(7)
    expect(readVfsTextFile(file.contentId)).toBe('<svg />')
    expect(getVfsFolderByPath('/Pictures')?.children?.[0]).toMatchObject({
      id: file.id,
      name: 'sketch-export.svg',
      type: 'image',
    })
  })

  it('keeps generated file names unique inside a folder', () => {
    const first = createVfsTextFile({
      content: 'one',
      folderPath: '/Audio',
      name: 'audio-board.json',
      type: 'document',
    })
    const second = createVfsTextFile({
      content: 'two',
      folderPath: '/Audio',
      name: 'audio-board.json',
      type: 'document',
    })

    expect(first.name).toBe('audio-board.json')
    expect(second.name).toBe('audio-board-2.json')
    expect(getVfsItemByPath('/Audio/audio-board-2.json')?.id).toBe(second.id)
  })
})
