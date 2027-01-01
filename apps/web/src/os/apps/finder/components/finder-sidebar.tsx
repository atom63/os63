import type { IconName } from '@atom63/icons/icons'
import { Icons } from '@atom63/icons/icons'
import { useFileDrop } from '@/os/files/file-drag'
import { cn } from '@atom63/os63/windowing'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from '@atom63/ui-react'
import { useFileWords } from '@/os/files/file-words'
import { VFS_TRASH_ID } from '@/services/vfs'
import { usePersonalizationStore } from '@/stores/personalization-store'
import { type FileSystemItem, getSidebarFolders } from '../file-system'
import { getVirtualFolderByPath } from '../virtual-folder-registry'

const PLACE_ICONS: Record<string, IconName> = {
  Applications: 'dashboard',
  Audio: 'musicNote',
  Documents: 'file',
  Downloads: 'download',
  Pictures: 'image',
  Trash: 'trash',
}

const getPlaceIcon = ({ name, path }: FileSystemItem): IconName =>
  getVirtualFolderByPath(path)?.sidebarIcon ?? PLACE_ICONS[name] ?? 'folder'

interface FinderSidebarProps {
  currentPath: string
  onNavigate: (path: string) => void
}

/** Finder's places: the folders a person keeps things in, then where everything is. */
export function FinderSidebar({ currentPath, onNavigate }: FinderSidebarProps) {
  const folders = getSidebarFolders()
  const isMac = usePersonalizationStore(state => state.osSystem === 'macos')
  const isTrash = (folder: FileSystemItem) => folder.id === VFS_TRASH_ID
  const isInside = (path: string) => currentPath === path || currentPath.startsWith(`${path}/`)
  const renderPlace = (folder: FileSystemItem) => (
    <FolderPlace
      folder={folder}
      isActive={isInside(folder.path)}
      key={folder.id}
      onClick={() => onNavigate(folder.path)}
    />
  )

  const home = (
    <SidebarMenuItem>
      <SidebarMenuButton isActive={currentPath === '/'} onClick={() => onNavigate('/')}>
        <Icons.home aria-hidden />
        <span>Home</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
  const trash = folders.filter(isTrash).map(renderPlace)
  const kept = folders.filter(folder => !isTrash(folder)).map(renderPlace)

  return (
    <SidebarProvider className="h-full min-h-0!" keyboardShortcut={false}>
      <Sidebar
        aria-label="Places"
        // File Explorer's places stand on the ground of its files.
        className={cn('w-full!', !isMac && '[background-color:var(--a63-surface-document)]!')}
        collapsible="none"
        role="navigation"
      >
        <SidebarContent className="in-data-window-phone:pb-(--os63-window-end)">
          {isMac ? (
            <>
              <PlaceGroup label="Favorites">{kept}</PlaceGroup>
              <PlaceGroup label="Locations">
                {home}
                {trash}
              </PlaceGroup>
            </>
          ) : (
            <>
              <PlaceGroup>{home}</PlaceGroup>
              <PlaceGroup label="Quick access">{kept}</PlaceGroup>
              <PlaceGroup>{trash}</PlaceGroup>
            </>
          )}
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  )
}

function PlaceGroup({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <SidebarGroup>
      {label && <SidebarGroupLabel>{label}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu>{children}</SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}

interface FolderPlaceProps {
  folder: FileSystemItem
  isActive: boolean
  onClick: () => void
}

/** A folder in the sidebar takes the files that are dropped on it. */
function FolderPlace({ folder, isActive, onClick }: FolderPlaceProps) {
  const { dropProps, isDropTarget } = useFileDrop(folder.appId ? null : folder.id)
  const words = useFileWords()
  const Icon = Icons[getPlaceIcon(folder)]
  return (
    <SidebarMenuItem>
      <div
        {...dropProps}
        className={cn(
          'rounded-sm',
          isDropTarget && 'outline-ring outline-2 -outline-offset-2 outline-solid'
        )}
      >
        <SidebarMenuButton isActive={isActive} onClick={onClick}>
          <Icon aria-hidden />
          <span>{folder.id === VFS_TRASH_ID ? words.trash : folder.name}</span>
        </SidebarMenuButton>
      </div>
    </SidebarMenuItem>
  )
}
