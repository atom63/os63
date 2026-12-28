import { formatFileSize } from '../file-system'
import { SelectionBox } from '@atom63/ui-react/desktop'
import { FinderItemContextMenu } from './finder-context-menu'
import { ListItem } from './finder-item'
import type { FileViewProps } from './types'
import { focusFile, useFileSelection } from './use-file-selection'

export function FileListView({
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
    layout: 'list',
    onOpen,
    onSelectedIdsChange,
    selectedIds: givenIds,
  })

  return (
    <div className="flex min-h-full flex-col">
      {/* Header row */}
      <div className="text-muted-foreground flex items-center gap-3 border-b [border-color:var(--a63-border-subtle)] px-3 py-2">
        <span className="flex-1 text-sm font-medium">Name</span>
        <span className="w-20 text-end text-sm font-medium">Size</span>
        <span className="w-24 text-end text-sm font-medium">Modified</span>
      </div>

      {/* The listbox fills the pane, so a press below the last file is a press beside the files. */}
      <div
        {...listProps}
        aria-label="Files"
        className="relative flex flex-1 flex-col gap-0.5 px-1 pt-1"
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
            <ListItem
              className="w-full"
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
            >
              <span className="text-muted-foreground w-20 text-end text-sm">
                {item.type === 'folder' ? '--' : formatFileSize(item.size)}
              </span>
              <span className="text-muted-foreground w-24 text-end text-sm">
                {item.modified || '--'}
              </span>
            </ListItem>
          </FinderItemContextMenu>
        ))}
        <SelectionBox box={selectionBox} />
      </div>
    </div>
  )
}
