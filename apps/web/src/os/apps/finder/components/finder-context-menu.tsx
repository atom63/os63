import { AppContextMenuItems } from '@atom63/os63'
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@atom63/ui-react'
import type { AppMenuItem } from '@atom63/ui-react/desktop'
import type { FileSystemItem } from '../file-system'

interface FinderItemContextMenuProps {
  children: React.ReactNode
  getMenu: () => readonly AppMenuItem[]
  isSelected: boolean
  item: FileSystemItem
  /** Selects only this file, when the menu opens on one outside the selection. */
  onSelect: () => void
}

export function FinderItemContextMenu({
  children,
  getMenu,
  isSelected,
  item,
  onSelect,
}: FinderItemContextMenuProps) {
  return (
    <ContextMenu
      onOpenChange={open => {
        if (open && !isSelected) onSelect()
      }}
    >
      <ContextMenuTrigger className="contents">{children}</ContextMenuTrigger>
      <ContextMenuContent aria-label={item.name}>
        <AppContextMenuItems items={getMenu()} />
      </ContextMenuContent>
    </ContextMenu>
  )
}

interface FinderEmptyContextMenuProps {
  children: React.ReactNode
  items: readonly AppMenuItem[]
  onOpen: () => void
}

/** The menu of the folder itself, on the space beside its files. */
export function FinderEmptyContextMenu({ children, items, onOpen }: FinderEmptyContextMenuProps) {
  return (
    <ContextMenu
      onOpenChange={open => {
        if (open) onOpen()
      }}
    >
      <ContextMenuTrigger className="contents">{children}</ContextMenuTrigger>
      <ContextMenuContent>
        <AppContextMenuItems items={items} />
      </ContextMenuContent>
    </ContextMenu>
  )
}
