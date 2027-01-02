import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  canChangeVfsItem,
  canPutBackVfsItem,
  copyVfsItems,
  createVfsFolder,
  createVfsTextFile,
  deleteVfsItemsForever,
  emptyVfsTrash,
  getSystemFiles,
  getVfsItemById,
  getVfsPlacements,
  getVfsMoveConflicts,
  getVfsSnapshot,
  getVfsFolderByPath,
  getVfsItemByPath,
  listVfsSidebarFolders,
  loadVfsRoot,
  moveVfsItems,
  putBackVfsItems,
  readVfsTextFile,
  redoVfsChange,
  renameVfsItem,
  resetVfs,
  restoreVfsPlacements,
  trashVfsItems,
  undoVfsChange,
} from './vfs'

describe('OS63 VFS', () => {
  beforeEach(() => {
    localStorage.clear()
    resetVfs()
  })

  it('puts items back where they were, and a new one in the Trash', () => {
    const note = createVfsTextFile({
      content: 'x',
      folderPath: '/Documents',
      name: 'Plan.md',
      type: 'markdown',
    })
    const before = getVfsPlacements()
    const folder = createVfsFolder('documents')
    if (!folder) throw new Error('no folder')
    renameVfsItem(folder.id, 'Trip')
    moveVfsItems([note.id], folder.id)

    restoreVfsPlacements(
      new Map([
        [note.id, before.get(note.id)],
        [folder.id, before.get(folder.id)],
      ])
    )
    expect(getVfsItemById(note.id)?.path).toBe('/Documents/Plan.md')
    expect(getVfsItemById(folder.id)?.path).toBe('/Trash/Trip')
  })

  it('gives two items back the names they had, whatever took those since', () => {
    const create = (name: string) =>
      createVfsTextFile({ content: 'x', folderPath: '/Documents', name, type: 'markdown' })
    const [one, two] = [create('One.md'), create('Two.md')]
    const before = getVfsPlacements()
    renameVfsItem(one.id, 'Spare.md')
    renameVfsItem(two.id, 'One.md')
    renameVfsItem(one.id, 'Two.md')

    restoreVfsPlacements(before)
    expect(getVfsItemById(one.id)?.name).toBe('One.md')
    expect(getVfsItemById(two.id)?.name).toBe('Two.md')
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

function addFile(name: string, folderPath = '/Documents') {
  return createVfsTextFile({ content: `text of ${name}`, folderPath, name, type: 'document' })
}

function addFolder(folderId: string, name: string) {
  const folder = createVfsFolder(folderId)
  if (!folder) throw new Error('No folder')
  renameVfsItem(folder.id, name)
  return folder.id
}

const list = (path: string) => getVfsFolderByPath(path)?.children?.map(item => item.name)
const pathOf = (id: string) => getVfsItemById(id)?.path

describe('file operations', () => {
  beforeEach(() => {
    localStorage.clear()
    resetVfs()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('moves a file to another folder, and undo puts it back', () => {
    const file = addFile('plan.txt')
    const work = addFolder('documents', 'Work')

    moveVfsItems([file.id], work)
    expect(pathOf(file.id)).toBe('/Documents/Work/plan.txt')
    expect(getVfsSnapshot().undoLabel).toBe('Move of “plan.txt”')

    undoVfsChange()
    expect(pathOf(file.id)).toBe('/Documents/plan.txt')
    redoVfsChange()
    expect(pathOf(file.id)).toBe('/Documents/Work/plan.txt')
    expect(readVfsTextFile(getVfsItemById(file.id)?.contentId)).toBe('text of plan.txt')
  })

  it('takes what is in a folder along when the folder moves or changes its name', () => {
    const work = addFolder('documents', 'Work')
    const file = addFile('plan.txt', '/Documents/Work')

    renameVfsItem(work, 'Archive')
    expect(pathOf(file.id)).toBe('/Documents/Archive/plan.txt')
    moveVfsItems([work], 'desktop')
    expect(pathOf(file.id)).toBe('/Desktop/Archive/plan.txt')
  })

  it('never moves a folder into itself, or a folder of the system', () => {
    const outer = addFolder('documents', 'Outer')
    const inner = addFolder(outer, 'Inner')

    expect(moveVfsItems([outer], inner)).toEqual([])
    expect(moveVfsItems([outer], outer)).toEqual([])
    expect(trashVfsItems(['documents'])).toEqual([])
    expect(canChangeVfsItem('documents')).toBe(false)
    expect(pathOf(inner)).toBe('/Documents/Outer/Inner')
  })

  it('keeps both files when a name is taken, or moves the other to the Trash', () => {
    const first = addFile('plan.txt', '/Desktop')
    const second = addFile('plan.txt')
    const third = addFile('Plan.txt', '/Audio')

    expect(getVfsMoveConflicts([second.id], 'desktop')).toEqual(['plan.txt'])
    moveVfsItems([second.id], 'desktop')
    expect(pathOf(second.id)).toBe('/Desktop/plan 2.txt')

    moveVfsItems([third.id], 'desktop', 'replace')
    expect(pathOf(third.id)).toBe('/Desktop/Plan.txt')
    expect(pathOf(first.id)).toBe('/Trash/plan.txt')
    undoVfsChange()
    expect(pathOf(third.id)).toBe('/Audio/Plan.txt')
    expect(pathOf(first.id)).toBe('/Desktop/plan.txt')
  })

  it('refuses a name that is taken or that would break a path', () => {
    const file = addFile('a.txt')
    addFile('b.txt')

    expect(renameVfsItem(file.id, 'B.txt')).toBe('taken')
    expect(renameVfsItem(file.id, 'a/b')).toBe('invalid')
    expect(renameVfsItem(file.id, '  ')).toBeNull()
    expect(pathOf(file.id)).toBe('/Documents/a.txt')
    expect(renameVfsItem(file.id, 'A.txt')).toBeNull()
    expect(pathOf(file.id)).toBe('/Documents/A.txt')
  })

  it('puts items of the Trash back where they came from, under the name they had', () => {
    const work = addFolder('documents', 'Work')
    const file = addFile('plan.txt', '/Documents/Work')
    const other = addFile('plan.txt', '/Desktop')
    trashVfsItems([other.id])
    trashVfsItems([file.id])
    expect(list('/Trash')).toEqual(['plan 2.txt', 'plan.txt'])

    putBackVfsItems([file.id])
    expect(pathOf(file.id)).toBe('/Documents/Work/plan.txt')

    trashVfsItems([file.id])
    trashVfsItems([work])
    expect(canPutBackVfsItem(file.id)).toBe(false)
    expect(canPutBackVfsItem(work)).toBe(true)
  })

  it('empties the Trash for good, contents included, and undo passes over it', () => {
    const kept = addFile('kept.txt')
    const gone = addFile('gone.txt')
    renameVfsItem(kept.id, 'still.txt')
    trashVfsItems([gone.id])
    deleteVfsItemsForever([kept.id])
    expect(getVfsItemById(kept.id)).not.toBeNull()

    emptyVfsTrash()
    expect(list('/Trash')).toEqual([])
    expect(readVfsTextFile(gone.contentId)).toBeNull()
    undoVfsChange()
    expect(pathOf(kept.id)).toBe('/Documents/kept.txt')
  })

  it('undoes a new folder by moving it to the Trash with what was put in it', () => {
    const folder = createVfsFolder('desktop')
    expect(folder?.name).toBe('untitled folder')
    expect(createVfsFolder('desktop')?.name).toBe('untitled folder 2')
    undoVfsChange()
    const file = addFile('plan.txt', '/Desktop/untitled folder')
    undoVfsChange()

    expect(list('/Desktop')).toEqual([])
    expect(pathOf(file.id)).toBe('/Trash/untitled folder/plan.txt')
    expect(createVfsFolder('trash')).toBeNull()
  })

  it('names copies the way a Mac does, and copies the contents', () => {
    const file = addFile('plan.txt')
    const [copy] = copyVfsItems([file], 'documents')
    const [second] = copyVfsItems([copy], 'documents')
    expect([copy.name, second.name]).toEqual(['plan copy.txt', 'plan copy 2.txt'])
    expect(copy.contentId).not.toBe(file.contentId)
    expect(readVfsTextFile(copy.contentId)).toBe('text of plan.txt')

    const [picture] = copyVfsItems(getSystemFiles('/Pictures').slice(0, 1), 'pictures')
    expect(picture.name).toBe('Daybreak Light copy.webp')
    expect(canChangeVfsItem(picture.id)).toBe(true)
  })

  it('leaves everything as it was when the browser has no room', () => {
    const file = addFile('plan.txt')
    const saved = localStorage.getItem('os63-vfs-root-v1')
    vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    expect(() => moveVfsItems([file.id], 'desktop')).toThrow()
    expect(pathOf(file.id)).toBe('/Documents/plan.txt')
    expect(localStorage.getItem('os63-vfs-root-v1')).toBe(saved)
    expect(getVfsSnapshot().undoLabel).toBeNull()
  })

  it('reads the files saved before, and gives them folders they lack', () => {
    const old = {
      children: [
        {
          children: [{ id: 'file-1', name: 'old.svg', path: '/Pictures/old.svg', type: 'image' }],
          id: 'pictures',
          name: 'Pictures',
          path: '/Pictures',
          type: 'folder',
        },
      ],
      id: 'root',
      name: 'Home',
      path: '/',
      type: 'folder',
    }
    localStorage.setItem('os63-vfs-root-v1', JSON.stringify(old))

    expect(list('/Pictures')).toEqual(['old.svg'])
    trashVfsItems(['file-1'])
    expect(list('/Trash')).toEqual(['old.svg'])
  })

  it('brings a moved file back to its place among the others', () => {
    const ids = ['1', '2', '3', '4'].map(name => {
      const id = createVfsFolder('documents')?.id ?? ''
      renameVfsItem(id, name)
      return id
    })
    const order = () =>
      getVfsItemById('documents')
        ?.children?.map(({ name }) => name)
        .join('')
    expect(order()).toBe('4321')
    moveVfsItems([ids[0], ids[2]], 'desktop')
    expect(order()).toBe('42')
    undoVfsChange()
    expect(order()).toBe('4321')
  })

  it('forgets steps whose files were deleted for good', () => {
    const kept = createVfsFolder('desktop')?.id ?? ''
    moveVfsItems([kept], 'documents')
    const label = getVfsSnapshot().undoLabel
    const gone = createVfsFolder('desktop')?.id ?? ''
    trashVfsItems([gone])
    emptyVfsTrash()
    expect(getVfsSnapshot().undoLabel).toBe(label)
  })

  it('removes the contents of a folder copy that ran out of room', () => {
    const folder = createVfsFolder('documents')
    if (!folder) throw new Error('No folder')
    const folderPath = folder.path
    createVfsTextFile({ content: 'a', folderPath, name: 'a.md', type: 'markdown' })
    createVfsTextFile({ content: 'b', folderPath, name: 'b.md', type: 'markdown' })
    const before = localStorage.length
    const setItem = localStorage.setItem.bind(localStorage)
    let writes = 0
    const spy = vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
      writes += 1
      if (writes > 1) throw new DOMException('full', 'QuotaExceededError')
      setItem(key, value)
    })
    const source = getVfsItemById(folder.id)
    expect(() => copyVfsItems(source ? [source] : [], 'desktop')).toThrow()
    spy.mockRestore()
    expect(localStorage.length).toBe(before)
  })

  it('does not sort files into a folder that is in the Trash', () => {
    const folder = createVfsFolder('documents')?.id ?? ''
    const file = createVfsFolder('documents')?.id ?? ''
    trashVfsItems([folder, file])
    expect(moveVfsItems([file], folder)).toEqual([])
    expect(canPutBackVfsItem(file)).toBe(true)
  })
})
