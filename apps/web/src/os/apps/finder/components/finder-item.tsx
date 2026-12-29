import { endFileDrag, isFileDraggable, useFileDrop } from '@/os/files/file-drag'
import { FileIcon, FileRowIcon } from '@/os/files/file-icon'
import { FileNameField } from '@atom63/os63'
import { cn, useIsMobile, useShortPress } from '@atom63/os63/windowing'
import type { ListSelection } from '@atom63/ui-react/desktop'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { useWindowHasKeyboard } from '@atom63/os63/windowing/components'
import { useRef, useState } from 'react'
import type { FileSystemItem } from '../file-system'

/** Files can be dropped on a folder that is saved, not on one that an app makes up. */
const getDropFolderId = (item: FileSystemItem) =>
  item.type === 'folder' && !item.appId ? item.id : null

/** A Mac paints selected files in the accent, and in grey once another window is in front. */
function useSelectionLook(isQuiet = false): 'accent' | 'quiet' | 'tint' {
  const isMac = usePersonalizationStore(state => state.osSystem === 'macos')
  const hasKeyboard = useWindowHasKeyboard()
  if (!isMac) return 'tint'
  return hasKeyboard && !isQuiet ? 'accent' : 'quiet'
}

type OptionProps = ReturnType<ListSelection['getItemProps']>

/**
 * One tap opens a file on a phone. Elsewhere two do, which a touch screen does not report as a double
 * click everywhere.
 */
function useOpening(option: OptionProps, onOpen: () => void, isRenaming: boolean) {
  const isPhone = useIsMobile()
  const shortPress = useShortPress(() => {
    showOpening()
    onOpen()
  })
  const lastTap = useRef(0)
  const [isOpening, setIsOpening] = useState(false)
  const showOpening = () => {
    setIsOpening(true)
    setTimeout(() => setIsOpening(false), 300)
  }
  if (isPhone) {
    return {
      isOpening,
      openingProps: {
        onClick: (event: React.MouseEvent) => {
          option.onClick(event)
          if (!isRenaming) shortPress.onClick(event)
        },
        onDoubleClick: undefined,
        onPointerDown: shortPress.onPointerDown,
      },
    }
  }
  return {
    isOpening,
    openingProps: {
      onDoubleClick: (event: React.MouseEvent) => {
        showOpening()
        option.onDoubleClick(event)
      },
      onTouchEnd: (event: React.TouchEvent) => {
        const isSecondTap = event.timeStamp - lastTap.current < 500
        lastTap.current = isSecondTap ? 0 : event.timeStamp
        if (!isSecondTap) return
        // The clicks of this tap would open it again.
        event.preventDefault()
        showOpening()
        onOpen()
      },
    },
  }
}

// Grid Item Component
interface GridItemProps {
  isSelected: boolean
  item: FileSystemItem
  isRenaming: boolean
  /** Ends the renaming: with the new name, or null to keep the old one. */
  onRenamed: (name: string | null, isFromKey: boolean) => void
  onDragStart: (event: React.DragEvent) => void
  onOpen: () => void
  /** What makes it an option of the listbox around it. */
  option: OptionProps
}

export function GridItem({
  item,
  isRenaming,
  isSelected,
  onDragStart,
  onOpen,
  onRenamed,
  option,
}: GridItemProps) {
  const look = useSelectionLook()
  const { isOpening, openingProps } = useOpening(option, onOpen, isRenaming)
  const { dropProps, isDropTarget } = useFileDrop(getDropFolderId(item))
  const nameField = (
    <FileNameField isFolder={item.type === 'folder'} name={item.name} onDone={onRenamed} />
  )

  return (
    <div
      {...option}
      className="group focus-visible:outline-ring flex size-26 cursor-default flex-col items-center gap-0.5 rounded-lg select-none focus-visible:outline-2"
      {...dropProps}
      data-file-id={item.id}
      draggable={!isRenaming && isFileDraggable(item.id)}
      onDragEnd={endFileDrag}
      onDragStart={onDragStart}
      {...openingProps}
    >
      {/* Icon Container with macOS-style backplate */}
      <div
        aria-hidden
        className={cn(
          'duration-fast relative size-20 rounded-lg p-4 transition-all',
          isOpening && 'scale-90 opacity-60',
          isDropTarget &&
            'ring-ring ring-2 [background:color-mix(in_oklch,var(--a63-action-primary)_15%,transparent)]',
          !isDropTarget &&
            (isSelected
              ? look === 'tint'
                ? 'ring-primary/20 ring-1 [background:color-mix(in_oklch,var(--a63-action-primary)_15%,transparent)]'
                : 'bg-(--a63-surface-control-hover)'
              : look === 'tint' && 'group-hover:[background:var(--a63-surface-control-hover)]')
        )}
      >
        <FileIcon item={item} />
      </div>

      {/* Label */}
      <div className="flex w-full justify-center">
        {isRenaming ? (
          nameField
        ) : (
          <span
            className={cn(
              'max-w-full truncate rounded-xs px-1.5 py-px text-center text-[13px] leading-tight transition-colors',
              isSelected && look !== 'quiet' && 'bg-primary text-primary-foreground',
              isSelected && look === 'quiet' && 'text-foreground bg-(--a63-surface-control-hover)',
              !isSelected && 'text-foreground'
            )}
          >
            {item.name}
          </span>
        )}
      </div>
    </div>
  )
}

// List Item Component
interface ListItemProps {
  children?: React.ReactNode
  className?: string
  /** Selected, but in a column the person has moved on from. */
  isQuiet?: boolean
  isSelected: boolean
  item: FileSystemItem
  isRenaming: boolean
  /** Ends the renaming: with the new name, or null to keep the old one. */
  onRenamed: (name: string | null, isFromKey: boolean) => void
  onDragStart: (event: React.DragEvent) => void
  onOpen: () => void
  /** What makes it an option of the listbox around it. */
  option: OptionProps
}

export function ListItem({
  children,
  className,
  item,
  isQuiet,
  isRenaming,
  isSelected,
  onDragStart,
  onOpen,
  onRenamed,
  option,
}: ListItemProps) {
  const look = useSelectionLook(isQuiet)
  const { isOpening, openingProps } = useOpening(option, onOpen, isRenaming)
  const { dropProps, isDropTarget } = useFileDrop(getDropFolderId(item))
  const nameField = (
    <FileNameField isFolder={item.type === 'folder'} name={item.name} onDone={onRenamed} />
  )

  return (
    <div
      {...option}
      className={cn(
        'duration-fast focus-visible:outline-ring text-foreground flex cursor-default items-center gap-3 rounded-md px-3 py-1.5 text-start select-none focus-visible:outline-2 focus-visible:-outline-offset-2 in-data-window-phone:min-h-11',
        className,
        isOpening && 'scale-[0.99] opacity-60',
        isDropTarget &&
          'ring-ring ring-2 [background:color-mix(in_oklch,var(--a63-action-primary)_15%,transparent)]',
        !isDropTarget &&
          (isSelected
            ? {
                accent: 'bg-primary text-primary-foreground',
                quiet: 'bg-(--a63-surface-control-hover)',
                tint: '[background:color-mix(in_oklch,var(--a63-action-primary)_15%,transparent)]',
              }[look]
            : look === 'tint' && 'hover:[background:var(--a63-surface-control-hover)]')
      )}
      {...dropProps}
      data-file-id={item.id}
      draggable={!isRenaming && isFileDraggable(item.id)}
      onDragEnd={endFileDrag}
      onDragStart={onDragStart}
      {...openingProps}
    >
      {/* Icon - Compact file icon */}
      <div className="relative flex size-5 shrink-0 items-center justify-center">
        <FileRowIcon isOnAccent={isSelected && look === 'accent'} item={item} />
      </div>

      {/* Label */}
      {isRenaming ? (
        <div className="flex-1">{nameField}</div>
      ) : (
        <span className="min-w-0 flex-1 truncate text-sm">{item.name}</span>
      )}

      {children}
    </div>
  )
}
