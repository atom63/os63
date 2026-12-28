import {
  SidebarItem,
  SidebarSection,
  useWindowManager,
  useWindowScroll,
  WindowScrollArea,
  WindowSidebar,
} from '@/os/components/window'
import type { IconName } from '@atom63/icons/icons'
import { useFileDrop } from '@/os/files/file-drag'
import { cn } from '@atom63/os63/windowing'
import { type FileSystemItem, getSidebarFolders } from '../file-system'
import { getVirtualFolderByPath } from '../virtual-folder-registry'

interface FinderSidebarProps {
  currentPath: string
  isOverlay?: boolean
  isVisible: boolean
  onClose?: () => void
  onNavigate: (path: string) => void
  onWidthChange?: (width: number) => void
  width: number
  windowId: string
}

export function FinderSidebar({
  currentPath,
  onNavigate,
  isVisible,
  width,
  onWidthChange,
  isOverlay = false,
  onClose,
  windowId,
}: FinderSidebarProps) {
  // Sidebar scroll persistence
  const isFocused = useWindowManager(state => state.focusedWindowId === windowId)
  const sidebarScrollRef = useWindowScroll<HTMLDivElement>(`${windowId}-sidebar`, isFocused)

  // Get root folders from filesystem
  const rootFolders = getSidebarFolders()

  const handleItemClick = (path: string) => {
    onNavigate(path)
    if (isOverlay) {
      onClose?.()
    }
  }

  const getFolderIcon = (folder: { name: string; path: string }): IconName => {
    const vf = getVirtualFolderByPath(folder.path)
    if (vf?.sidebarIcon) return vf.sidebarIcon

    const icons: Record<string, IconName> = {
      Documents: 'file',
      Pictures: 'image',
      Audio: 'musicNote',
      Downloads: 'download',
      Applications: 'dashboard',
      Trash: 'trash',
    }
    return icons[folder.name] ?? 'folder'
  }

  return (
    <WindowSidebar
      hasToolbar
      isOverlay={isOverlay}
      isVisible={isVisible}
      onClose={onClose}
      onWidthChange={onWidthChange}
      width={width}
    >
      {/* Favorites Section */}
      <SidebarSection title="Favorites">
        <SidebarItem
          icon="home"
          isSelected={currentPath === '/'}
          label="Home"
          onClick={() => handleItemClick('/')}
        />
      </SidebarSection>

      {/* Locations Section - Root Folders */}
      <WindowScrollArea viewportRef={sidebarScrollRef}>
        <SidebarSection title="Locations">
          {rootFolders.map(folder => (
            <SidebarPlace folder={folder} key={folder.id}>
              <SidebarItem
                icon={getFolderIcon(folder)}
                isSelected={
                  currentPath === folder.path || currentPath.startsWith(`${folder.path}/`)
                }
                label={folder.name}
                onClick={() => handleItemClick(folder.path)}
              />
            </SidebarPlace>
          ))}
        </SidebarSection>
      </WindowScrollArea>
    </WindowSidebar>
  )
}

/** A place in the sidebar takes the files that are dropped on it. */
function SidebarPlace({ children, folder }: { children: React.ReactNode; folder: FileSystemItem }) {
  const { dropProps, isDropTarget } = useFileDrop(folder.appId ? null : folder.id)
  return (
    <div
      {...dropProps}
      className={cn(
        'rounded-sm',
        isDropTarget && 'outline-ring outline-2 -outline-offset-2 outline-solid'
      )}
    >
      {children}
    </div>
  )
}
