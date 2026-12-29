import { type IconName, Icons } from '@atom63/icons/icons'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from '@atom63/ui-react'

export type NotesFolderId = 'deleted' | 'notes'

export const NOTES_FOLDERS: readonly { icon: IconName; id: NotesFolderId; label: string }[] = [
  { icon: 'folder', id: 'notes', label: 'Notes' },
  { icon: 'trash', id: 'deleted', label: 'Recently Deleted' },
]

interface NotesSidebarProps {
  counts: Record<NotesFolderId, number>
  folder: NotesFolderId
  onSelect: (folder: NotesFolderId) => void
}

export function NotesSidebar({ counts, folder, onSelect }: NotesSidebarProps) {
  return (
    <SidebarProvider className="h-full min-h-0!" keyboardShortcut={false}>
      <Sidebar aria-label="Folders" className="w-full!" collapsible="none" role="navigation">
        <SidebarContent className="in-data-window-phone:pb-(--os63-window-end)">
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {NOTES_FOLDERS.map(({ icon, id, label }) => {
                  const Icon = Icons[icon]
                  return (
                    <SidebarMenuItem key={id}>
                      <SidebarMenuButton
                        aria-current={id === folder ? 'page' : undefined}
                        isActive={id === folder}
                        onClick={() => onSelect(id)}
                      >
                        <Icon aria-hidden />
                        <span className="flex-1">{label}</span>
                        <span className="text-muted-foreground text-xs">{counts[id]}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  )
}
