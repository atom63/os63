import { usePersonalizationStore } from '@/stores/personalization-store'
import type { OsSystemId } from '@atom63/os63/windowing'

/** What each system calls the same places and commands. Saved data keeps one name for both. */
const FILE_WORDS = {
  macos: {
    asColumns: 'as Columns',
    asIcons: 'as Icons',
    asList: 'as List',
    copyName: 'Copy Name',
    deleteForever: 'Delete Immediately…',
    emptyTrash: 'Empty Trash',
    getInfo: 'Get Info',
    modified: 'Date Modified',
    moveHere: 'Move Item Here',
    moveManyHere: 'Move Items Here',
    newFolder: 'New Folder',
    newWindow: 'New Finder Window',
    putBack: 'Put Back',
    showInFolder: 'Show in Enclosing Folder',
    sortBy: 'Sort By',
    trash: 'Trash',
    trashItems: 'Move to Trash',
  },
  windows: {
    asColumns: 'Columns',
    asIcons: 'Icons',
    asList: 'List',
    copyName: 'Copy name',
    deleteForever: 'Delete permanently…',
    emptyTrash: 'Empty Recycle Bin',
    getInfo: 'Properties',
    modified: 'Date modified',
    moveHere: 'Move here',
    moveManyHere: 'Move here',
    newFolder: 'New folder',
    newWindow: 'New File Explorer window',
    putBack: 'Restore',
    showInFolder: 'Open file location',
    sortBy: 'Sort by',
    trash: 'Recycle Bin',
    trashItems: 'Delete',
  },
} as const satisfies Record<OsSystemId, Record<string, string>>

export type FileWords = (typeof FILE_WORDS)[OsSystemId]

export const getFileWords = (): FileWords => FILE_WORDS[usePersonalizationStore.getState().osSystem]

export const useFileWords = (): FileWords =>
  FILE_WORDS[usePersonalizationStore(state => state.osSystem)]
