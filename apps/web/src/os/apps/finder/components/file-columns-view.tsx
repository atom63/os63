import { useWindowHasKeyboard } from '@atom63/os63/windowing/components'
import { Icons } from '@atom63/icons/icons'
import { SelectionBox } from '@atom63/ui-react/desktop'
import { useEffect, useRef } from 'react'
import type { FileSystemItem } from '../file-system'
import { FinderItemContextMenu } from './finder-context-menu'
import { ListItem } from './finder-item'
import type { FileViewProps } from './types'
import { focusFile, useFileSelection } from './use-file-selection'

export interface FileColumn {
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
  onSelect: (path: string, selectedIds: ReadonlySet<string>) => void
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
    onSelect(column.path, new Set([id]))
    focusFile(ref.current, id)
  }

  return (
    <div className="flex h-full overflow-x-auto" ref={ref}>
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
          onSelectedIdsChange={ids => onSelect(column.path, ids)}
        />
      ))}
    </div>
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
  const { getItemProps, listProps, listRef, selectedIds, selectionBox } = useFileSelection({
    isActive,
    items,
    layout: 'list',
    onOpen,
    onSelectedIdsChange,
    selectedIds: column.selectedIds,
  })

  const columnProps: typeof listProps = {
    ...listProps,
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
      {...columnProps}
      aria-label={name}
      className="relative flex w-52 shrink-0 flex-col overflow-y-auto border-e [border-color:var(--a63-border-subtle)] p-1"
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
            onSelect={() => onSelectedIdsChange(new Set([item.id]))}
          >
            <ListItem
              className="shrink-0 gap-2 px-2 py-1"
              isQuiet={!isActive}
              isRenaming={renamingId === item.id && isActive}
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
  )
}
