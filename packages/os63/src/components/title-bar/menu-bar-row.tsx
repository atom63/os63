import { AppLogo } from '@atom63/brand'
import { type AppMenuItem, AppMenubar } from '@atom63/ui-react/desktop'
import { useMemo } from 'react'
import { useIsMobile } from '../../windowing'
import type { WindowMenus } from '../../windowing'
import { useFocusBack } from './use-focus-back'
import { useAppMenus, useSystemMenu } from './use-menu-bar-menus'

/** A phone has no keyboard to press them on. The keys themselves work all the same. */
const hideKeys = (items: readonly AppMenuItem[]): AppMenuItem[] =>
  items.map(item => {
    if (item === 'separator') return item
    if ('items' in item) return { ...item, items: hideKeys(item.items) }
    return { ...item, keys: undefined }
  })

/** One row of menus: the system's, the app in front's own, then its commands. An open one follows the pointer. */
export function MenuBarMenus() {
  const systemMenu = useSystemMenu()
  const app = useAppMenus()
  const isMobile = useIsMobile()
  const focusBack = useFocusBack()

  const menus = useMemo((): WindowMenus => {
    const system = {
      id: 'system',
      items: isMobile ? hideKeys(systemMenu) : systemMenu,
      label: 'System',
      title: <AppLogo className="size-4" height={16} variant="symbol" />,
    }
    if (!app) return [system]
    const own = {
      id: 'app',
      // A phone's menu bar has no room for the app's menus, so they move in here.
      items: isMobile
        ? hideKeys([...app.menus, 'separator' as const, ...app.appMenu])
        : app.appMenu,
      label: app.appName,
      title: <span className="font-bold">{app.appName}</span>,
    }
    return isMobile ? [system, own] : [system, own, ...app.menus]
  }, [app, isMobile, systemMenu])

  return <AppMenubar aria-label="Menu bar" menus={menus} {...focusBack} />
}
