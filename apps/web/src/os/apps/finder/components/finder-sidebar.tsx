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
import { VFS_TRASH_ID } from '@/services/vfs'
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

  return (
    <SidebarProvider className="h-full min-h-0!" keyboardShortcut={false}>
      <Sidebar aria-label="Places" className="w-full!" collapsible="none" role="navigation">
        <SidebarContent className="in-data-window-phone:pb-(--os63-window-end)">
          <SidebarGroup>
            <SidebarGroupLabel>Favorites</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {folders.filter(folder => !isTrash(folder)).map(renderPlace)}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
          <SidebarGroup>
            <SidebarGroupLabel>Locations</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton isActive={currentPath === '/'} onClick={() => onNavigate('/')}>
                    <Icons.home aria-hidden />
                    <span>Home</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                {folders.filter(isTrash).map(renderPlace)}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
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
          <span>{folder.name}</span>
        </SidebarMenuButton>
      </div>
    </SidebarMenuItem>
  )
}
