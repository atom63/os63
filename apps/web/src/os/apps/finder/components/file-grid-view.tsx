import { SelectionBox } from '@atom63/ui-react/desktop'
import { FinderItemContextMenu } from './finder-context-menu'
import { GridItem } from './finder-item'
import type { FileViewProps } from './types'
import { focusFile, useFileSelection } from './use-file-selection'

export function FileGridView({
  items,
  getMenu,
  onDragStart,
  onOpen,
  onRenamed,
  onSelectedIdsChange,
  renamingId,
  selectedIds: givenIds,
}: FileViewProps) {
  const { getItemProps, listProps, listRef, selectedIds, selectionBox } = useFileSelection({
    items,
    layout: 'grid',
    onOpen,
    onSelectedIdsChange,
    selectedIds: givenIds,
  })

  // The listbox fills the pane, so a press below the last file is a press beside the files.
  return (
    <div
      {...listProps}
      aria-label="Files"
      className="relative grid min-h-full grid-cols-[repeat(auto-fill,--spacing(32))] content-start justify-around gap-6 p-6 in-data-window-phone:grid-cols-[repeat(auto-fill,minmax(--spacing(26),1fr))] in-data-window-phone:justify-items-center in-data-window-phone:gap-x-2 in-data-window-phone:p-4"
      ref={listRef}
    >
      {items.map(item => (
        <FinderItemContextMenu
          item={item}
          key={item.id}
          getMenu={getMenu}
          isSelected={selectedIds.has(item.id)}
          onSelect={() => onSelectedIdsChange(new Set([item.id]))}
        >
          <GridItem
            isSelected={selectedIds.has(item.id)}
            item={item}
            isRenaming={renamingId === item.id}
            onDragStart={event => onDragStart(event, item.id)}
            onRenamed={(name, isFromKey) => {
              onRenamed(item.id, name)
              if (isFromKey) focusFile(listRef.current, item.id)
            }}
            onOpen={() => onOpen([item])}
            option={getItemProps(item.id)}
          />
        </FinderItemContextMenu>
      ))}
      <SelectionBox box={selectionBox} />
    </div>
  )
}
