import type { FileSystemItem } from '../file-system'
import { formatFileSize } from '../file-system'
import { FinderItemContextMenu } from './finder-context-menu'
import { ListItem } from './finder-item'
import { useFileSelection } from './use-file-selection'

interface FileListViewProps {
  items: FileSystemItem[]
  onCopyName: (item: FileSystemItem) => void
  onDrop?: (
    draggedItem: { id: string; name: string; path: string; type: string },
    targetPath: string
  ) => void
  onGetInfo: (item: FileSystemItem) => void
  onOpen: (items: FileSystemItem[]) => void
  onSelectedIdsChange: (selectedIds: ReadonlySet<string>) => void
  selectedIds: ReadonlySet<string>
}

export function FileListView({
  items,
  onCopyName,
  onDrop,
  onGetInfo,
  onOpen,
  onSelectedIdsChange,
  selectedIds: givenIds,
}: FileListViewProps) {
  const { getItemProps, listProps, listRef, selectedIds } = useFileSelection({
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
        className="flex flex-1 flex-col gap-0.5 px-1 pt-1"
        ref={listRef}
      >
        {items.map(item => (
          <FinderItemContextMenu
            item={item}
            key={item.id}
            onCopyName={onCopyName}
            onGetInfo={onGetInfo}
            onOpen={() => onOpen([item])}
          >
            <ListItem
              className="w-full"
              isSelected={selectedIds.has(item.id)}
              item={item}
              onDrop={onDrop}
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
      </div>
    </div>
  )
}
