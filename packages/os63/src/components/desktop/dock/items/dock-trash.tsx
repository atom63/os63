import { type DragEvent, useState } from 'react'
import type { DesktopFilesConfig, DesktopTrash } from '../../../../core/desktop-files'
import { DockMenu } from '../dock-menu'
import { LauncherItemButton } from './launcher-item-button'
import { LauncherItemIconStack } from './launcher-item-icon-stack'
import { useOverviewLauncherAction } from './use-overview-launcher-action'

interface DockTrashProps {
  files: DesktopFilesConfig
  trash: DesktopTrash
}

/** Opens what was thrown away, and takes the files dropped on it. */
export function DockTrash({ files, trash }: DockTrashProps) {
  const { getMenu, id, isEmpty, name, onOpen } = trash
  const [isDropTarget, setIsDropTarget] = useState(false)
  const open = useOverviewLauncherAction(onOpen)

  return (
    <DockMenu
      getItems={() => [{ id: 'open', label: 'Open', run: open }, 'separator', ...getMenu()]}
    >
      <LauncherItemButton
        aria-label={isEmpty ? `${name}, empty` : name}
        className={isDropTarget ? 'brightness-75' : undefined}
        data-drop-target={isDropTarget ? '' : undefined}
        data-slot="os-launcher-trash"
        onClick={open}
        onDragLeave={() => setIsDropTarget(false)}
        onDragOver={(event: DragEvent) => {
          const effect = files.getDropEffect(event, id)
          setIsDropTarget(effect !== null)
          if (!effect) return
          event.preventDefault()
          event.dataTransfer.dropEffect = effect
        }}
        onDrop={(event: DragEvent) => {
          setIsDropTarget(false)
          if (!files.getDropEffect(event, id)) return
          event.preventDefault()
          files.onDrop(event, id)
        }}
      >
        <LauncherItemIconStack
          appId={isEmpty ? 'trash' : 'trash-full'}
          iconName="trash"
          label={name}
        />
      </LauncherItemButton>
    </DockMenu>
  )
}
