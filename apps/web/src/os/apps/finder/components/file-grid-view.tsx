import type { FileSystemItem } from '../file-system'
import { FinderItemContextMenu } from './finder-context-menu'
import { GridItem } from './finder-item'
import { useFileSelection } from './use-file-selection'

interface FileGridViewProps {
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

export function FileGridView({
  items,
  onCopyName,
  onDrop,
  onGetInfo,
  onOpen,
  onSelectedIdsChange,
  selectedIds: givenIds,
}: FileGridViewProps) {
  const { getItemProps, listProps, listRef, selectedIds } = useFileSelection({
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
      className="grid min-h-full grid-cols-[repeat(auto-fill,--spacing(32))] content-start justify-around gap-6 p-6"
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
          <GridItem
            isSelected={selectedIds.has(item.id)}
            item={item}
            onDrop={onDrop}
            onOpen={() => onOpen([item])}
            option={getItemProps(item.id)}
          />
        </FinderItemContextMenu>
      ))}
    </div>
  )
}
