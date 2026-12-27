import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from '@atom63/ui-react'
import type { FileSystemItem } from '../file-system'
import type { ViewMode } from './types'

interface FinderItemContextMenuProps {
  children: React.ReactNode
  item: FileSystemItem
  onCopyName: (item: FileSystemItem) => void
  onGetInfo: (item: FileSystemItem) => void
  onOpen: (item: FileSystemItem) => void
}

export function FinderItemContextMenu({
  children,
  item,
  onCopyName,
  onGetInfo,
  onOpen,
}: FinderItemContextMenuProps) {
  return (
    <ContextMenu>
      <ContextMenuTrigger className="contents">{children}</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onClick={() => onOpen(item)}>Open</ContextMenuItem>
        <ContextMenuItem onClick={() => onGetInfo(item)}>Get Info</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={() => onCopyName(item)}>Copy Name</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}

interface FinderEmptyContextMenuProps {
  children: React.ReactNode
  onSetViewMode: (mode: ViewMode) => void
  viewMode: ViewMode
}

export function FinderEmptyContextMenu({
  children,
  onSetViewMode,
  viewMode,
}: FinderEmptyContextMenuProps) {
  return (
    <ContextMenu>
      <ContextMenuTrigger className="contents">{children}</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuCheckboxItem
          checked={viewMode === 'grid'}
          onClick={() => onSetViewMode('grid')}
        >
          View as Icons
        </ContextMenuCheckboxItem>
        <ContextMenuCheckboxItem
          checked={viewMode === 'list'}
          onClick={() => onSetViewMode('list')}
        >
          View as List
        </ContextMenuCheckboxItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
