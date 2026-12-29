import { Icons } from '@atom63/icons/icons'
import {
  SearchField,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from '@atom63/ui-react'
import { useState } from 'react'
import {
  SETTINGS_SECTIONS,
  type SettingsSectionId,
  type SettingsSectionInfo,
} from './settings-sections'
import { SettingsTile } from './settings-tile'

const matches = ({ keywords, label }: SettingsSectionInfo, query: string) => {
  const text = `${label} ${keywords}`.toLowerCase()
  return query
    .toLowerCase()
    .split(/\s+/)
    .every(word => text.includes(word))
}

interface SettingsSidebarProps {
  /** In a narrow window the list is the first page: each row leads on, and none is marked. */
  isPage?: boolean
  onSelect: (id: SettingsSectionId) => void
  section: SettingsSectionId
}

export function SettingsSidebar({ isPage = false, onSelect, section }: SettingsSidebarProps) {
  const [query, setQuery] = useState('')
  const found = SETTINGS_SECTIONS.filter(info => matches(info, query.trim()))

  return (
    <SidebarProvider className="h-full min-h-0!" keyboardShortcut={false}>
      <Sidebar aria-label="Settings pages" className="w-full!" collapsible="none" role="navigation">
        <SidebarHeader>
          <SearchField
            aria-label="Search settings"
            onValueChange={setQuery}
            placeholder="Search"
            value={query}
            variant="filled"
          />
        </SidebarHeader>
        <SidebarContent
          className={isPage ? 'in-data-window-phone:pb-(--os63-window-end)' : undefined}
        >
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {found.map(({ className, icon, id, label }) => {
                  const isCurrent = !isPage && id === section
                  return (
                    <SidebarMenuItem key={id}>
                      <SidebarMenuButton
                        aria-current={isCurrent ? 'page' : undefined}
                        isActive={isCurrent}
                        size={isPage ? 'lg' : 'md'}
                        data-section={id}
                        onClick={() => onSelect(id)}
                      >
                        <SettingsTile className={className} icon={icon} />
                        <span className="flex-1">{label}</span>
                        {isPage && (
                          <span aria-hidden className="text-muted-foreground">
                            <Icons.chevronRight />
                          </span>
                        )}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
              {found.length === 0 && (
                <p className="text-muted-foreground p-3 text-sm">No settings found</p>
              )}
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  )
}
