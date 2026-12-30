import { useFileWords } from '@/os/files/file-words'
import { cn } from '@atom63/os63/windowing'
import { Icons } from '@atom63/icons/icons'
import { Button } from '@atom63/ui-react'
import {
  type FileSort,
  formatFileDate,
  getFileKind,
  getSortLabels,
  type SortKey,
} from '../file-query'
import { formatFileSize } from '../file-system'
import { SelectionBox } from '@atom63/ui-react/desktop'
import { FinderItemContextMenu } from './finder-context-menu'
import { ListItem } from './finder-item'
import type { FileViewProps } from './types'
import { focusFile, useFileSelection } from './use-file-selection'

/** The columns after the name, each once the window has room for it. */
const DETAILS = [
  { className: 'hidden w-28 @md:block', key: 'modified' },
  { className: 'w-18 text-end', key: 'size' },
  { className: 'hidden w-28 @xl:block', key: 'kind' },
] as const satisfies readonly { className: string; key: SortKey }[]

function getDetail(item: FileViewProps['items'][number], key: SortKey): string {
  if (key === 'modified') return formatFileDate(item.modified) ?? '--'
  if (key === 'size') return formatFileSize(item.size) || '--'
  return getFileKind(item)
}

interface FileListViewProps extends FileViewProps {
  onSort: (key: SortKey) => void
  sort: FileSort | null
}

export function FileListView({
  items,
  getMenu,
  onDragStart,
  onOpen,
  onRenamed,
  onSelectedIdsChange,
  onSort,
  renamingId,
  selectedIds: givenIds,
  sort,
}: FileListViewProps) {
  const { getItemProps, listProps, listRef, selectedIds, selectionBox } = useFileSelection({
    items,
    layout: 'list',
    onOpen,
    onSelectedIdsChange,
    selectedIds: givenIds,
  })

  const labels = getSortLabels(useFileWords())

  const renderHeading = (key: SortKey, className: string) => (
    <div className={className} key={key}>
      <Button
        aria-label={`Sort by ${labels[key]}`}
        aria-pressed={sort?.key === key}
        className="-mx-1 px-1"
        onClick={() => onSort(key)}
        size="xs"
        tone="muted"
        variant="ghost"
      >
        {labels[key]}
        {sort?.key === key &&
          (sort.isDescending ? <Icons.chevronDown aria-hidden /> : <Icons.chevronUp aria-hidden />)}
      </Button>
    </div>
  )

  return (
    <div className="@container flex min-h-full flex-col">
      <div className="flex shrink-0 items-center gap-3 border-b [border-color:var(--a63-border-subtle)] px-4 py-0.5">
        {renderHeading('name', 'min-w-0 flex-1 ps-8')}
        {DETAILS.map(({ className, key }) => renderHeading(key, className))}
      </div>

      {/* The listbox fills the pane, so a press below the last file is a press beside the files. */}
      <div
        {...listProps}
        aria-label="Files"
        className="relative flex flex-1 flex-col p-1"
        ref={listRef}
      >
        {items.map((item, index) => (
          <FinderItemContextMenu
            item={item}
            key={item.id}
            getMenu={getMenu}
            isSelected={selectedIds.has(item.id)}
            onSelect={() => onSelectedIdsChange(new Set([item.id]))}
          >
            <ListItem
              className={cn('w-full', index % 2 === 1 && 'bg-muted/40')}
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
              {DETAILS.map(({ className, key }) => (
                <span className={cn('truncate text-xs opacity-70', className)} key={key}>
                  {getDetail(item, key)}
                </span>
              ))}
            </ListItem>
          </FinderItemContextMenu>
        ))}
        <SelectionBox box={selectionBox} />
      </div>
    </div>
  )
}
