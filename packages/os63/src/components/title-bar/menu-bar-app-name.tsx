import { AppMenubar, AppMenuItems } from '@atom63/ui-react/desktop'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@atom63/ui-react'
import {
  useFocusedWindowId,
  useFocusedWindowMenus,
  useIsMobile,
  useWindowManager,
} from '../../windowing'

/** The app in front: its own menu, then its commands. */
export function MenuBarAppName() {
  const windowId = useFocusedWindowId()
  const appName = useWindowManager(state => {
    const window = state.windows.get(state.focusedWindowId ?? '')
    return window && state.apps.get(window.appId)?.name
  })
  const menus = useFocusedWindowMenus()
  const closeWindow = useWindowManager(state => state.closeWindow)
  const minimizeWindow = useWindowManager(state => state.minimizeWindow)
  const isMobile = useIsMobile()

  if (!windowId || !appName) return null

  return (
    <div className="flex min-w-0 items-center gap-0.5" data-slot="desktop-menu-bar-app-menus">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button size="xs" variant="ghost" />}>
          <span className="text-sm font-semibold">{appName}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-45" sideOffset={6}>
          {/* A phone's menu bar has no room for the app's menus, so they move in here. */}
          {isMobile && menus.length > 0 ? (
            <>
              <AppMenuItems items={menus} />
              <DropdownMenuSeparator />
            </>
          ) : null}
          <DropdownMenuItem onClick={() => minimizeWindow(windowId)}>Minimize</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={() => closeWindow(windowId)}>Quit {appName}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {isMobile || menus.length === 0 ? null : (
        <AppMenubar aria-label={`${appName} menus`} menus={menus} />
      )}
    </div>
  )
}
