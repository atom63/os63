import { useRequestedSection } from '@/os/apps/settings/open-settings'
import { createVfsFolder, renameVfsItem, trashVfsItems, VFS_DESKTOP_ID } from '@/services/vfs'
import { useNotesStore } from '@atom63/os63'
import { expect, it } from 'vitest'
import { getSearchItems } from './search-items'

const find = (title: string) => getSearchItems().filter(item => item.title === title)

it('finds files and folders, but not those in the Trash or the apps', () => {
  const id = createVfsFolder(VFS_DESKTOP_ID)?.id ?? ''
  renameVfsItem(id, 'Holiday')
  expect(find('Holiday')).toMatchObject([{ detail: 'Desktop', group: 'Folders' }])
  trashVfsItems([id])
  expect(find('Holiday')).toEqual([])
  expect(find('Notes')).toEqual([])
  expect(new Set(getSearchItems().map(({ id }) => id)).size).toBe(getSearchItems().length)
})

it('finds notes by what is written in them, but not deleted ones', () => {
  const { create, trash, update } = useNotesStore.getState()
  const id = create()
  update(id, {
    content: ['Shopping', 'Milk and eggs'].map(text => ({
      content: [{ text, type: 'text' }],
      type: 'paragraph',
    })),
    type: 'doc',
  })
  expect(find('Shopping')).toMatchObject([{ detail: 'Milk and eggs', group: 'Notes' }])
  trash(id)
  expect(find('Shopping')).toEqual([])
})

it('opens Settings at the page that was found', () => {
  find('Desktop & Dock')[0]?.onOpen()
  expect(useRequestedSection.getState().section).toBe('dock')
})
