import { usePersonalizationStore } from '@/stores/personalization-store'
import { getVfsItemById, getVfsSnapshot, resetVfs, type VfsItem } from '@/services/vfs'
import type { AppCommand } from '@atom63/ui-react/desktop'
import type { DragEvent } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createFolder,
  findFile,
  getFileCommands,
  getFileContextMenu,
  renameFile,
  useFileActions,
} from './file-actions'
import { dropFiles, getFileDropEffect, startFileDrag } from './file-drag'

const toastError = vi.hoisted(() => vi.fn())
vi.mock('sonner', () => ({ toast: { error: toastError } }))

const names = (folderId: string) =>
  (getVfsItemById(folderId)?.children ?? []).map(({ name }) => name).sort()

function make(folderId: string, name: string): string {
  const id = createFolder(folderId)
  if (!id) throw new Error(`No folder in ${folderId}`)
  renameFile(id, name)
  return id
}

const commandsFor = (folderId: string, ids: readonly string[]) =>
  getFileCommands({
    copiedIds: useFileActions.getState().copiedIds,
    folderId,
    items: ids.map(findFile).filter((item): item is VfsItem => item !== null),
    onOpen: () => {},
    onRename: () => {},
    onSelect: () => {},
    snapshot: getVfsSnapshot(),
  })

const run = (command: AppCommand) => {
  expect(command.disabled).not.toBe(true)
  command.run?.()
}

function dragEvent(altKey = false): DragEvent {
  const data = new Map<string, string>()
  return {
    altKey,
    dataTransfer: {
      setData: (type: string, value: string) => data.set(type, value),
      get types() {
        return [...data.keys()]
      },
    },
    preventDefault: vi.fn(),
  } as unknown as DragEvent
}

beforeEach(() => {
  localStorage.clear()
  resetVfs()
  useFileActions.setState({ copiedIds: [], question: null })
  toastError.mockReset()
})

describe('file commands', () => {
  it('names what Undo takes back', () => {
    const id = make('documents', 'Plans')
    run(commandsFor('documents', [id]).trash)
    expect(names('trash')).toEqual(['Plans'])
    const { undo } = commandsFor('documents', [])
    expect(undo.label).toBe('Undo Move of “Plans” to Trash')
    run(undo)
    expect(names('documents')).toEqual(['Plans'])
  })

  it('pastes a copy, or moves what was copied', () => {
    const id = make('documents', 'Plans')
    run(commandsFor('documents', [id]).copy)
    run(commandsFor('desktop', []).paste)
    expect(names('desktop')).toEqual(['Plans'])
    run(commandsFor('downloads', []).moveHere)
    expect(names('documents')).toEqual([])
    expect(names('downloads')).toEqual(['Plans'])
  })

  it('leaves the folders of the system alone, and only copies its pictures', () => {
    const folder = commandsFor('root', ['documents'])
    expect([folder.rename, folder.trash, folder.duplicate].every(({ disabled }) => disabled)).toBe(
      true
    )
    const picture = commandsFor('pictures', ['system-picture-daybreak-light'])
    expect(picture.trash.disabled).toBe(true)
    expect(picture.rename.disabled).toBe(true)
    run(picture.duplicate)
    expect(names('pictures')).toEqual(['Daybreak Light copy.webp'])
  })

  it('offers Put Back and a question before deleting in the Trash', () => {
    const id = make('documents', 'Plans')
    run(commandsFor('documents', [id]).trash)
    const commands = commandsFor('trash', [id])
    expect(
      getFileContextMenu(commands).flatMap(item => (item === 'separator' ? [] : [item.label]))
    ).toEqual(['Put Back', 'Delete Immediately…', 'Empty Trash…'])
    run(commands.deleteForever)
    expect(useFileActions.getState().question).toEqual({
      ids: [id],
      kind: 'delete',
      windowId: null,
    })
    expect(names('trash')).toEqual(['Plans'])
    run(commands.trash)
    expect(names('documents')).toEqual(['Plans'])
  })

  it('uses the words of the system, also for a step saved under another name', () => {
    usePersonalizationStore.setState({ osSystem: 'windows' })
    try {
      const id = make('documents', 'Plans')
      const { trash } = commandsFor('documents', [id])
      expect(trash.label).toBe('Delete')
      run(trash)
      const inBin = commandsFor('trash', [id])
      expect(inBin.trash.label).toBe('Restore')
      expect(inBin.emptyTrash.label).toBe('Empty Recycle Bin…')
      expect(inBin.undo.label).toBe('Undo Move of “Plans” to Recycle Bin')
    } finally {
      usePersonalizationStore.setState({ osSystem: 'macos' })
    }
  })

  it('says why a name cannot be used', () => {
    make('documents', 'Plans')
    const id = make('documents', 'Ideas')
    renameFile(id, 'plans')
    expect(toastError.mock.lastCall?.[0]).toBe('The name “plans” is already taken.')
    renameFile(id, 'a/b')
    expect(toastError.mock.lastCall?.[0]).toBe('The name “a/b” can’t be used.')
    expect(names('documents')).toEqual(['Ideas', 'Plans'])
  })

  it('says so when the browser has no room, and changes nothing', () => {
    const id = make('documents', 'Plans')
    const setItem = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError')
    })
    run(commandsFor('documents', [id]).trash)
    setItem.mockRestore()
    expect(toastError).toHaveBeenCalledOnce()
    expect(names('documents')).toEqual(['Plans'])
  })
})

describe('dragging files', () => {
  it('moves to another folder and copies with Option', () => {
    const id = make('documents', 'Plans')
    const event = dragEvent()
    startFileDrag(event, [id])
    expect(getFileDropEffect(event, 'documents')).toBeNull()
    expect(getFileDropEffect(event, id)).toBeNull()
    expect(getFileDropEffect({ ...event, altKey: true }, 'desktop')).toBe('copy')
    expect(getFileDropEffect(event, 'desktop')).toBe('move')
    dropFiles(event, 'desktop')
    expect([names('documents'), names('desktop')]).toEqual([[], ['Plans']])
  })

  it('asks when the folder has a file with that name', () => {
    make('desktop', 'Plans')
    const id = make('documents', 'Plans')
    const event = dragEvent()
    startFileDrag(event, [id])
    dropFiles(event, 'desktop')
    expect(useFileActions.getState().question).toEqual({
      folderId: 'desktop',
      ids: [id],
      kind: 'conflict',
      names: ['Plans'],
      windowId: null,
    })
    expect(names('documents')).toEqual(['Plans'])
  })

  it('copies pictures of the system, and never drags its folders', () => {
    const event = dragEvent()
    startFileDrag(event, ['documents'])
    expect(event.preventDefault).toHaveBeenCalled()
    startFileDrag(event, ['system-picture-daybreak-dark'])
    expect(getFileDropEffect(event, 'pictures')).toBeNull()
    expect(getFileDropEffect(event, 'trash')).toBeNull()
    expect(getFileDropEffect(event, 'desktop')).toBe('copy')
  })
})
