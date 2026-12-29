import { getSettingsSections } from '@/os/apps/settings/settings-sections'
import { SettingsTile } from '@/os/apps/settings/settings-tile'
import { openSettings } from '@/os/apps/settings/open-settings'
import { type FileSystemItem, getFolderByPath } from '@/os/apps/finder/file-system'
import { openFile } from '@/os/files/file-actions'
import { FileRowIcon } from '@/os/files/file-icon'
import { VFS_TRASH_ID } from '@/services/vfs'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { Icons } from '@atom63/icons/icons'
import {
  getNoteSummary,
  getNoteText,
  isBlankSticky,
  type SearchItem,
  useNotesStore,
} from '@atom63/os63'
import { useWindowManager } from '@atom63/os63/windowing/components'

const getSettingsItems = (): SearchItem[] => {
  const isWindows = usePersonalizationStore.getState().osSystem === 'windows'
  return getSettingsSections().map(({ className, icon, iconClassName, id, keywords, label }) => ({
    group: isWindows ? 'Settings' : 'System Settings',
    icon: <SettingsTile className={className} icon={icon} iconClassName={iconClassName} />,
    id: `settings-${id}`,
    keywords,
    onOpen: () => openSettings(id),
    title: label,
  }))
}

/** Every file and folder but those in the Trash. Apps are found as apps, not as files. */
function getFileItems(): SearchItem[] {
  const found: SearchItem[] = []
  const visit = (items: readonly FileSystemItem[], folder?: string) => {
    for (const item of items) {
      if (item.id === VFS_TRASH_ID || (item.appId && !item.url)) continue
      found.push({
        detail: folder,
        group: item.type === 'folder' ? 'Folders' : 'Documents',
        icon: (
          <span className="flex size-5 items-center justify-center">
            <FileRowIcon item={item} />
          </span>
        ),
        id: `file-${item.id}`,
        onOpen: () => openFile(item),
        title: item.name,
      })
      visit(item.children ?? [], item.name)
    }
  }
  visit(getFolderByPath('/')?.children ?? [])
  return found
}

function openNote(id: string): void {
  useNotesStore.getState().open(id)
  useWindowManager.getState().launchApp('notes')
}

const getNoteItems = (): SearchItem[] =>
  useNotesStore
    .getState()
    .notes.filter(note => !note.deletedAt && !isBlankSticky(note))
    .map(note => {
      const { preview, title } = getNoteSummary(note.doc)
      return {
        detail: preview,
        group: 'Notes',
        icon: <Icons.appNotes aria-hidden className="size-4" />,
        id: `note-${note.id}`,
        keywords: getNoteText(note.doc),
        onOpen: () => openNote(note.id),
        title: title || 'New Note',
      }
    })

/** What Spotlight finds in the apps: the pages of Settings, files and notes. */
export const getSearchItems = (): SearchItem[] => [
  ...getSettingsItems(),
  ...getFileItems(),
  ...getNoteItems(),
]
