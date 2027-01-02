import { Icons } from '@atom63/icons/icons'
import { cn } from '@atom63/os63/windowing'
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
  type SettingsSectionId,
  type SettingsSectionInfo,
  useSettingsSections,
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
  const found = useSettingsSections().filter(info => matches(info, query.trim()))

  return (
    <SidebarProvider className="h-full min-h-0!" keyboardShortcut={false}>
      <Sidebar
        aria-label="Settings pages"
        // eslint-disable-next-line atom63/no-component-override -- gap: a Sidebar always has the sidebar's ground, and as a page the list is the content.
        className={cn('w-full!', isPage && 'bg-transparent!')}
        collapsible="none"
        role="navigation"
      >
        <SidebarHeader
          className={isPage ? 'px-inset' : undefined}
          // As a page the list lies on the content's ground, and its field takes the fill for that one.
          data-a63-ground={isPage ? 'base' : undefined}
        >
          <SearchField
            aria-label="Search settings"
            onValueChange={setQuery}
            placeholder="Search"
            value={query}
            variant="filled"
          />
        </SidebarHeader>
        <SidebarContent className="in-data-window-phone:pb-(--os63-window-end)">
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {found.map(({ className, icon, iconClassName, id, label }) => {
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
                        <SettingsTile
                          className={className}
                          icon={icon}
                          iconClassName={iconClassName}
                        />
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
