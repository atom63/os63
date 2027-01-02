import { useMemo } from 'react'
import type { DesktopFileActions } from '../../core/desktop-files'
import type { WindowMenus } from '../../core/types'
import { useOs63 } from '../../provider'
import { getFileItemId, useDesktopItemsStore } from '../../stores/desktop-items-store'
import { useWindowManager } from '../../windowing'

/** What the host's commands can ask of the desktop. */
export const desktopFileActions: DesktopFileActions = {
  rename: fileId => {
    const { selectItem, setRenamingFile } = useDesktopItemsStore.getState()
    selectItem(getFileItemId(fileId))
    setRenamingFile(fileId)
  },
}

/** The commands of the desktop's own app, which answer while no window is in front. */
export function useDesktopMenus(): WindowMenus {
  const { desktopAppId, desktopFiles } = useOs63()
  const app = useWindowManager(state => state.apps.get(desktopAppId ?? ''))
  const launchApp = useWindowManager(state => state.launchApp)
  const selectedFileId = useDesktopItemsStore(state => {
    const item = state.items.get(state.selectedItemId ?? '')
    return item?.type === 'file' ? item.fileId : null
  })

  return useMemo(() => {
    if (!app) return []
    if (desktopFiles) return desktopFiles.getMenus(selectedFileId, desktopFileActions)
    return [
      {
        id: 'file',
        items: [
          {
            id: 'new-window',
            label: `New ${app.name} Window`,
            run: () => void launchApp(app.id, {}, { isNewWindow: true }),
          },
        ],
        label: 'File',
      },
    ]
  }, [app, desktopFiles, launchApp, selectedFileId])
}
