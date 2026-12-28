import { AppMenubar, AppMenuItems, type AppMenu } from '@atom63/ui-react/desktop'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@atom63/ui-react'
import { useOs63 } from '../../provider'
import {
  useFocusedWindowId,
  useFocusedWindowMenus,
  useIsMobile,
  useWindowManager,
} from '../../windowing'

/** The app in front, or the desktop's own app: its menu, then its commands. */
export function MenuBarAppName() {
  const { desktopAppId } = useOs63()
  const windowId = useFocusedWindowId()
  const app = useWindowManager(state => {
    const window = state.windows.get(state.focusedWindowId ?? '')
    return state.apps.get(window?.appId ?? desktopAppId ?? '')
  })
  const windowMenus = useFocusedWindowMenus()
  const closeWindow = useWindowManager(state => state.closeWindow)
  const launchApp = useWindowManager(state => state.launchApp)
  const minimizeWindow = useWindowManager(state => state.minimizeWindow)
  const toggleOverview = useWindowManager(state => state.toggleOverview)
  const isMobile = useIsMobile()

  if (!app) return null

  const appName = app.name
  const desktopMenus: AppMenu[] = [
    {
      id: 'file',
      items: [
        { id: 'new-window', label: `New ${appName} Window`, run: () => void launchApp(app.id) },
      ],
      label: 'File',
    },
    {
      id: 'window',
      items: [{ id: 'overview', label: 'Window Overview', run: toggleOverview }],
      label: 'Window',
    },
  ]
  const menus = windowId ? windowMenus : desktopMenus

  return (
    <div className="flex min-w-0 items-center" data-slot="desktop-menu-bar-app-menus">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button size="xs" tone="neutral" variant="ghost" />}>
          <span className="font-bold">{appName}</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="min-w-45" sideOffset={6}>
          {/* A phone's menu bar has no room for the app's menus, so they move in here. */}
          {isMobile && menus.length > 0 ? (
            <>
              <AppMenuItems items={menus} />
              <DropdownMenuSeparator />
            </>
          ) : null}
          {windowId ? (
            <>
              <DropdownMenuItem onClick={() => minimizeWindow(windowId)}>Minimize</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => closeWindow(windowId)}>
                Quit {appName}
              </DropdownMenuItem>
            </>
          ) : (
            <DropdownMenuItem onClick={() => launchApp('about-system')}>
              About This System
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {isMobile || menus.length === 0 ? null : (
        <AppMenubar aria-label={`${appName} menus`} menus={menus} />
      )}
    </div>
  )
}
