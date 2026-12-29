import { useWindowHasKeyboard, WindowScrollArea } from '@atom63/os63/windowing/components'
import { useFileDrop } from '@/os/files/file-drag'
import { Icons } from '@atom63/icons/icons'
import { SelectionBox } from '@atom63/ui-react/desktop'
import { cn } from '@atom63/os63/windowing'
import { useEffect, useRef } from 'react'
import type { FileSystemItem } from '../file-system'
import { FinderItemContextMenu } from './finder-context-menu'
import { ListItem } from './finder-item'
import type { FileViewProps } from './types'
import { focusFile, useFileSelection } from './use-file-selection'

export interface FileColumn {
  /** The saved folder it shows, or null for one that takes no files. */
  folderId: string | null
  /** The column the person is in. Those before it show the way here. */
  isActive: boolean
  items: FileSystemItem[]
  name: string
  path: string
  selectedIds: ReadonlySet<string>
}

interface FileColumnsViewProps extends Omit<
  FileViewProps,
  'items' | 'onSelectedIdsChange' | 'selectedIds'
> {
  columns: readonly FileColumn[]
  /** Goes to a column and selects files in it. */
  onSelect: (column: FileColumn, selectedIds: ReadonlySet<string>) => void
}

/** Folders side by side: each one opens in the column after it. */
export function FileColumnsView({ columns, onSelect, ...props }: FileColumnsViewProps) {
  const ref = useRef<HTMLDivElement>(null)
  const count = columns.length

  // The newest column is the one to look at.
  useEffect(() => {
    const list = ref.current
    if (count > 0) list?.scrollTo({ behavior: 'smooth', left: list.scrollWidth })
  }, [count])

  const goTo = (column: FileColumn | undefined, id: string | undefined) => {
    if (!column || !id) return
    onSelect(column, new Set([id]))
    focusFile(ref.current, id)
  }

  return (
    <WindowScrollArea
      orientation="horizontal"
      onMouseDownCapture={event => {
        // A press elsewhere keeps the new name, also when it takes the column with the field away.
        const { activeElement } = document
        if (!props.renamingId || !(activeElement instanceof HTMLInputElement)) return
        if (event.target !== activeElement) activeElement.blur()
      }}
      scrollbarGutter={false}
      scrollFade={false}
      viewportClassName="*:h-full"
      viewportRef={ref}
    >
      <div className="flex h-full">
        {columns.map((column, index) => (
          <Column
            {...props}
            column={column}
            key={column.path}
            onEnter={() => {
              const next = columns.at(index + 1)
              goTo(next, next?.items.at(0)?.id)
            }}
            onLeave={() => {
              const previous = index > 0 ? columns[index - 1] : undefined
              goTo(previous, previous?.selectedIds.values().next().value)
            }}
            onSelectedIdsChange={ids => onSelect(column, ids)}
          />
        ))}
      </div>
    </WindowScrollArea>
  )
}

interface ColumnProps extends Omit<FileViewProps, 'items' | 'selectedIds'> {
  column: FileColumn
  onEnter: () => void
  onLeave: () => void
}

function Column({
  column,
  getMenu,
  onDragStart,
  onEnter,
  onLeave,
  onOpen,
  onRenamed,
  onSelectedIdsChange,
  renamingId,
}: ColumnProps) {
  const { isActive, items, name } = column
  const hasKeyboard = useWindowHasKeyboard()
  const { dropProps, isDropTarget } = useFileDrop(column.folderId)
  const hasSelected = useRef(false)
  const handleSelect = (ids: ReadonlySet<string>) => {
    hasSelected.current = true
    onSelectedIdsChange(ids)
  }
  const { getItemProps, listProps, listRef, selectedIds, selectionBox } = useFileSelection({
    isActive,
    items,
    layout: 'list',
    onOpen,
    onSelectedIdsChange: handleSelect,
    selectedIds: column.selectedIds,
  })

  // A press moves the person to this column, also when what it selects was selected already: the
  // folder that leads to the next column, or nothing in an empty folder.
  const enterOnPress = (event: React.MouseEvent) => {
    if (isActive || hasSelected.current || event.button === 1) return
    const option = event.target instanceof Element && event.target.closest('[data-file-id]')
    const id = option instanceof HTMLElement ? option.dataset.fileId : undefined
    handleSelect(new Set(id ? [id] : []))
  }

  const columnProps: typeof listProps = {
    ...listProps,
    onMouseDown: event => {
      listProps.onMouseDown(event)
      enterOnPress(event)
    },
    onKeyDown: event => {
      const hasModifier = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey
      const isSideways = event.key === 'ArrowLeft' || event.key === 'ArrowRight'
      if (!hasKeyboard || hasModifier || !isSideways || renamingId) {
        listProps.onKeyDown(event)
        return
      }
      event.preventDefault()
      if (event.key === 'ArrowLeft') onLeave()
      else onEnter()
    },
  }

  return (
    <div
      {...dropProps}
      onContextMenuCapture={event => {
        // A long press on a phone comes without a mouse press before it.
        hasSelected.current = false
        enterOnPress(event)
      }}
      onMouseDownCapture={() => {
        hasSelected.current = false
      }}
      className={cn(
        'flex w-52 shrink-0 flex-col border-e [border-color:var(--a63-border-subtle)]',
        isDropTarget && 'outline-ring outline-2 -outline-offset-2 outline-solid'
      )}
    >
      <WindowScrollArea
        orientation="vertical"
        scrollbarGutter={false}
        // The list fills the column, so a press under its files is a press on it.
        viewportClassName="flex flex-col *:shrink-0 *:grow"
      >
        <div className="flex min-h-full flex-col">
          <div
            {...columnProps}
            aria-label={name}
            className="relative flex grow flex-col p-1"
            ref={listRef}
          >
            {items.map(item => {
              const isSelected = selectedIds.has(item.id)
              return (
                <FinderItemContextMenu
                  getMenu={getMenu}
                  isSelected={isSelected && isActive}
                  item={item}
                  key={item.id}
                  onSelect={() => handleSelect(new Set([item.id]))}
                >
                  <ListItem
                    className="shrink-0 gap-2 px-2 py-1 in-data-window-phone:px-3"
                    isQuiet={!isActive}
                    isRenaming={renamingId === item.id}
                    isSelected={isSelected}
                    item={item}
                    onDragStart={event => onDragStart(event, item.id)}
                    onOpen={() => onOpen([item])}
                    onRenamed={(newName, isFromKey) => {
                      onRenamed(item.id, newName)
                      if (isFromKey) focusFile(listRef.current, item.id)
                    }}
                    option={getItemProps(item.id)}
                  >
                    {item.type === 'folder' && (
                      <span className="opacity-60">
                        <Icons.chevronRight aria-hidden className="size-4" />
                      </span>
                    )}
                  </ListItem>
                </FinderItemContextMenu>
              )
            })}
            <SelectionBox box={selectionBox} />
          </div>
        </div>
      </WindowScrollArea>
    </div>
  )
}
