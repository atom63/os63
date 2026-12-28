import { type IconName, Icons } from '@atom63/icons/icons'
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

export type SettingsSectionId =
  'about' | 'appearance' | 'atom63' | 'dock' | 'location' | 'wallpaper'

export interface SettingsSectionInfo {
  /** The colour of the tile behind the icon. */
  className: string
  icon: IconName
  id: SettingsSectionId
  /** What is on the page, for the search. */
  keywords: string
  label: string
}

export const SETTINGS_SECTIONS: readonly SettingsSectionInfo[] = [
  {
    className: 'bg-category-blue',
    icon: 'sun',
    id: 'appearance',
    keywords: 'mode light dark auto accent color text size icon style vivid graphite',
    label: 'Appearance',
  },
  {
    className: 'bg-category-neutral',
    icon: 'appWindow',
    id: 'dock',
    keywords: 'dock size magnification hide minimize animate indicators taskbar',
    label: 'Desktop & Dock',
  },
  {
    className: 'bg-category-cyan',
    icon: 'image',
    id: 'wallpaper',
    keywords: 'background picture desktop',
    label: 'Wallpaper',
  },
  {
    className: 'bg-category-green',
    icon: 'location',
    id: 'location',
    keywords: 'city time zone weather',
    label: 'Location',
  },
  {
    className: 'bg-category-violet',
    icon: 'palette',
    id: 'atom63',
    keywords:
      'design system theme modern aqua retro terminal surface tint radius font icons system reset',
    label: 'Atom63',
  },
  {
    className: 'bg-category-gray',
    icon: 'info',
    id: 'about',
    keywords: 'version source code credits',
    label: 'About',
  },
]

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
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {found.map(({ className, icon, id, label }) => {
                  const Icon = Icons[icon]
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
                        <span
                          aria-hidden
                          className={cn(
                            'flex size-5 shrink-0 items-center justify-center rounded-sm text-(--a63-on-media-foreground)',
                            className
                          )}
                        >
                          <Icon className="size-3.5" />
                        </span>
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
