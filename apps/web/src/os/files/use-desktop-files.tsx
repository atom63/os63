import { useVfs } from '@/services/use-vfs'
import { VFS_DESKTOP_ID, VFS_TRASH_ID, type VfsItem } from '@/services/vfs'
import type { DesktopFileActions, DesktopFilesConfig } from '@atom63/os63'
import { useWindowManager } from '@atom63/os63/windowing/components'
import type { AppCommand } from '@atom63/ui-react/desktop'
import { useMemo } from 'react'
import {
  type FileCommands,
  getEditMenuItems,
  getFileCommands,
  getFileContextMenu,
  getFolderContextMenu,
  openFile,
  renameFile,
  useFileActions,
} from './file-actions'
import { dropFiles, endFileDrag, getFileDropEffect, startFileDrag } from './file-drag'
import { FileIcon } from './file-icon'
import { useFileWords } from './file-words'

const goToFolder = (path: string) => void useWindowManager.getState().launchApp('finder', { path })

const goTo = (id: string, label: string, path: string, keys?: string): AppCommand => ({
  id,
  keys,
  label,
  run: () => goToFolder(path),
})

/** The files in Finder's Desktop folder, as the desktop shows them, with Finder's commands. */
export function useDesktopFiles(): DesktopFilesConfig {
  const snapshot = useVfs()
  const words = useFileWords()
  const copiedIds = useFileActions(state => state.copiedIds)
  const items = useMemo(
    () => snapshot.root.children?.find(({ id }) => id === VFS_DESKTOP_ID)?.children ?? [],
    [snapshot.root]
  )
  const files = useMemo(
    () =>
      items.map(item => ({
        icon: <FileIcon item={item} />,
        id: item.id,
        isFolder: item.type === 'folder',
        name: item.name,
      })),
    [items]
  )

  return useMemo(() => {
    const find = (id: string | null): VfsItem | undefined => items.find(item => item.id === id)
    const getCommands = (id: string | null, { rename }: DesktopFileActions): FileCommands => {
      const item = find(id)
      return getFileCommands({
        copiedIds,
        folderId: VFS_DESKTOP_ID,
        items: item ? [item] : [],
        onOpen: opened => opened.forEach(openFile),
        onRename: rename,
        onSelect: () => {},
        snapshot,
      })
    }
    return {
      files,
      getDesktopMenu: actions => getFolderContextMenu(getCommands(null, actions), VFS_DESKTOP_ID),
      getDropEffect: (event, folderId) => getFileDropEffect(event, folderId ?? VFS_DESKTOP_ID),
      getFileMenu: (fileId, actions) => getFileContextMenu(getCommands(fileId, actions)),
      getMenus: (selectedId, actions) => {
        const commands = getCommands(selectedId, actions)
        return [
          {
            id: 'file',
            items: [
              {
                id: 'new-window',
                keys: 'Mod+N',
                label: words.newWindow,
                run: () =>
                  void useWindowManager.getState().launchApp('finder', {}, { isNewWindow: true }),
              },
              commands.newFolder,
              commands.open,
              'separator',
              commands.rename,
              commands.duplicate,
              'separator',
              commands.trash,
              commands.emptyTrash,
            ],
            label: 'File',
          },
          { id: 'edit', items: getEditMenuItems(commands), label: 'Edit' },
          {
            id: 'go',
            items: [
              goTo('home', 'Home', '/', 'Shift+Mod+H'),
              goTo('desktop', 'Desktop', '/Desktop', 'Shift+Mod+D'),
              goTo('documents', 'Documents', '/Documents', 'Shift+Mod+O'),
              goTo('trash', words.trash, '/Trash'),
            ],
            label: 'Go',
          },
        ]
      },
      onDragEnd: endFileDrag,
      onDragStart: (event, fileId) => startFileDrag(event, [fileId]),
      onDrop: (event, folderId) => dropFiles(event, folderId ?? VFS_DESKTOP_ID),
      onOpen: fileId => {
        const item = find(fileId)
        if (item) openFile(item)
      },
      onRename: renameFile,
      trash: {
        getMenu: () =>
          getFolderContextMenu(
            getFileCommands({
              copiedIds,
              folderId: VFS_TRASH_ID,
              items: [],
              onOpen: () => {},
              onRename: () => {},
              onSelect: () => {},
              snapshot,
            }),
            VFS_TRASH_ID
          ),
        id: VFS_TRASH_ID,
        isEmpty: !snapshot.root.children?.find(({ id }) => id === VFS_TRASH_ID)?.children?.length,
        name: words.trash,
        onOpen: () => goToFolder('/Trash'),
      },
    }
  }, [copiedIds, files, items, snapshot, words])
}
