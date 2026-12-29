/**
 * File Icon
 * A file or folder of the host on the desktop: picked, opened, named and dragged here
 */

import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from '@atom63/ui-react'
import { useEffect, useRef, useState } from 'react'
import type { DesktopFile, DesktopFilesConfig } from '../../../../core/desktop-files'
import { useDesktopItemsStore } from '../../../../stores/desktop-items-store'
import { useShortPress } from '../../../../windowing/core/hooks/use-short-press'
import { AppContextMenuItems } from '../../../files/app-context-menu-items'
import { FileNameField } from '../../../files/file-name-field'
import { desktopFileActions } from '../../use-desktop-menus'
import { IconBase } from './icon-base'

interface FileIconProps {
  config: DesktopFilesConfig
  file: DesktopFile
  isSelected: boolean
  onDragEnd: () => void
  onDragStart: (event: React.DragEvent) => void
  onSelect: () => void
  /** One press opens it, as on a phone. A press on the desktop selects it first. */
  opensOnPress?: boolean
}

export function FileIcon({
  config,
  file,
  isSelected,
  onDragEnd,
  onDragStart,
  onSelect,
  opensOnPress = false,
}: FileIconProps) {
  const isRenaming = useDesktopItemsStore(state => state.renamingFileId === file.id)
  const setRenamingFile = useDesktopItemsStore(state => state.setRenamingFile)
  const [isDragging, setIsDragging] = useState(false)
  const [isDropTarget, setIsDropTarget] = useState(false)
  const lastTap = useRef(0)
  const ref = useRef<HTMLDivElement>(null)
  const shortPress = useShortPress(() => config.onOpen(file.id))

  // The home screen of a phone scrolls, and a new file comes last on it.
  useEffect(() => {
    if (opensOnPress && isRenaming) ref.current?.scrollIntoView({ block: 'nearest' })
  }, [isRenaming, opensOnPress])

  const handleDragOver = (event: React.DragEvent) => {
    if (!file.isFolder) return
    const effect = config.getDropEffect(event, file.id)
    if (!effect) return
    event.preventDefault()
    event.dataTransfer.dropEffect = effect
    setIsDropTarget(true)
  }

  return (
    <ContextMenu
      onOpenChange={open => {
        if (open) onSelect()
      }}
    >
      <ContextMenuTrigger className="contents">
        {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events -- focus selects it, and its keys are the desktop's commands */}
        <div
          aria-label={file.name}
          aria-selected={isSelected}
          className="focus-visible:outline-ring block cursor-default rounded-lg focus-visible:outline-2"
          draggable={!isRenaming && !opensOnPress}
          onClick={event => {
            event.stopPropagation()
            onSelect()
            if (opensOnPress && !isRenaming) shortPress.onClick(event)
          }}
          onDoubleClick={opensOnPress ? undefined : () => config.onOpen(file.id)}
          onDragEnd={() => {
            setIsDragging(false)
            config.onDragEnd()
            onDragEnd()
          }}
          onDragLeave={() => setIsDropTarget(false)}
          onDragOver={handleDragOver}
          onDragStart={event => {
            onSelect()
            setIsDragging(true)
            config.onDragStart(event, file.id)
            onDragStart(event)
          }}
          onDrop={event => {
            setIsDropTarget(false)
            if (!file.isFolder || !config.getDropEffect(event, file.id)) return
            event.preventDefault()
            config.onDrop(event, file.id)
          }}
          onFocus={event => {
            if (event.target === event.currentTarget) onSelect()
          }}
          onTouchEnd={event => {
            if (opensOnPress) return
            // A touch screen does not report two taps as a double click everywhere.
            const isSecondTap = event.timeStamp - lastTap.current < 500
            lastTap.current = isSecondTap ? 0 : event.timeStamp
            if (!isSecondTap) return
            event.preventDefault()
            config.onOpen(file.id)
          }}
          onPointerDown={shortPress.onPointerDown}
          ref={ref}
          role="option"
          tabIndex={0}
        >
          <IconBase
            isDragging={isDragging}
            isSelected={isSelected || isDropTarget}
            label={file.name}
            nameField={
              isRenaming ? (
                <FileNameField
                  isFolder={file.isFolder}
                  name={file.name}
                  onDone={(name, isFromKey) => {
                    setRenamingFile(null)
                    if (name !== null) config.onRename(file.id, name)
                    if (isFromKey) ref.current?.focus({ preventScroll: true })
                  }}
                />
              ) : undefined
            }
          >
            {file.icon}
          </IconBase>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-56">
        <AppContextMenuItems items={config.getFileMenu(file.id, desktopFileActions)} />
      </ContextMenuContent>
    </ContextMenu>
  )
}
