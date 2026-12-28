import type { AppMenuItem } from '@atom63/ui-react/desktop'
import type { FileSystemItem } from '../file-system'

export type ViewMode = 'columns' | 'grid' | 'list'

export interface NavigationState {
  /** The folder itself, so the window stays with it when its name or place changes. */
  folderId?: string
  /** Current path in the filesystem (e.g., '/', '/Documents', '/Pictures/Avatars') */
  path: string
  /** The folder that the first column shows, in the view as columns. */
  root: string
}

export interface FileViewProps {
  /** The rows of the context menu for the selected files. */
  getMenu: () => readonly AppMenuItem[]
  items: FileSystemItem[]
  onDragStart: (event: React.DragEvent, id: string) => void
  onOpen: (items: FileSystemItem[]) => void
  /** Ends the renaming of a file: with its new name, or null to keep the old one. */
  onRenamed: (id: string, name: string | null) => void
  onSelectedIdsChange: (selectedIds: ReadonlySet<string>) => void
  renamingId: string | null
  selectedIds: ReadonlySet<string>
}
