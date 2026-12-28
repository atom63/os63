import { AppMenubar, AppMenuItems } from '@atom63/ui-react/desktop'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@atom63/ui-react'
import { useIsMobile } from '../../windowing'
import { useAppMenus } from './use-menu-bar-menus'

/** The app in front, or the desktop's own app: its menu, then its commands. */
export function MenuBarAppName() {
  const app = useAppMenus()
  const isMobile = useIsMobile()

  if (!app) return null
  const { appMenu, appName, menus } = app

  return (
    <div className="flex min-w-0 items-center" data-slot="desktop-menu-bar-app-menus">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button size="xs" tone="neutral" variant="ghost" />}>
          <span className="font-bold">{appName}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-45" sideOffset={6}>
          {/* A phone's menu bar has no room for the app's menus, so they move in here. */}
          {isMobile ? (
            <>
              <AppMenuItems items={menus} />
              <DropdownMenuSeparator />
            </>
          ) : null}
          <AppMenuItems items={appMenu} />
        </DropdownMenuContent>
      </DropdownMenu>

      {isMobile ? null : <AppMenubar aria-label={`${appName} menus`} menus={menus} />}
    </div>
  )
}
