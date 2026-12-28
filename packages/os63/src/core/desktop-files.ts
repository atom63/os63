/**
 * The files on the desktop. The shell draws them, places them and lets people pick, name and drag
 * them. What a file is, and what happens to it, belongs to the host.
 */

import type { AppMenu, AppMenuItem } from '@atom63/ui-react/desktop'
import type { DragEvent, ReactNode } from 'react'

export interface DesktopFile {
  /** Drawn at the size of an app icon. */
  icon: ReactNode
  id: string
  isFolder: boolean
  name: string
}

export interface DesktopFileActions {
  /** Starts editing the file's name on the desktop. */
  rename: (fileId: string) => void
}

type DropEffect = 'copy' | 'move'

export interface DesktopFilesConfig {
  /** The rows for the desktop's own context menu. */
  getDesktopMenu: (actions: DesktopFileActions) => readonly AppMenuItem[]
  /** What a drop would do, or null when it would do nothing. No folder means the desktop itself. */
  getDropEffect: (event: DragEvent, folderId: string | null) => DropEffect | null
  getFileMenu: (fileId: string, actions: DesktopFileActions) => readonly AppMenuItem[]
  /** The menu bar and its shortcuts while no window is in front. */
  getMenus: (selectedId: string | null, actions: DesktopFileActions) => AppMenu[]
  files: readonly DesktopFile[]
  onDragEnd: () => void
  onDragStart: (event: DragEvent, fileId: string) => void
  onDrop: (event: DragEvent, folderId: string | null) => void
  onOpen: (fileId: string) => void
  onRename: (fileId: string, name: string) => void
}
