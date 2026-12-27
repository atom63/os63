import {
  SidebarItem,
  SidebarSection,
  useWindowManager,
  useWindowScroll,
  WindowScrollArea,
  WindowSidebar,
} from '@/os/components/window'
import type { IconName } from '@atom63/icons/icons'
import { getSidebarFolders } from '../file-system'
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
            <SidebarItem
              icon={getFolderIcon(folder)}
              isSelected={currentPath === folder.path || currentPath.startsWith(`${folder.path}/`)}
              key={folder.id}
              label={folder.name}
              onClick={() => handleItemClick(folder.path)}
            />
          ))}
        </SidebarSection>
      </WindowScrollArea>
    </WindowSidebar>
  )
}
