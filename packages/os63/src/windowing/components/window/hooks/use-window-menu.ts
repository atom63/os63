import type { AppCommand, AppMenu, AppMenuItem } from '@atom63/ui-react/desktop'
import { useEffect, useRef } from 'react'
import type { WindowMenus } from '../../../core/types'
import { useWindowManager } from '../stores/window-manager'

function findItem(items: readonly AppMenuItem[], [id, ...rest]: string[]): AppCommand | undefined {
  for (const item of items) {
    if (item === 'separator' || item.id !== id) continue
    return 'items' in item ? findItem(item.items, rest) : item
  }
  return undefined
}

/** The menus with commands that run whatever the app passed last, so a stored copy never goes stale. */
function withLatestCommands(menus: WindowMenus, latest: () => WindowMenus): WindowMenus {
  const followMenu = (menu: AppMenu, parents: string[]): AppMenu => {
    const path = [...parents, menu.id]
    return { ...menu, items: menu.items.map(item => followItem(item, path)) }
  }
  const followItem = (item: AppMenuItem, parents: string[]): AppMenuItem => {
    if (item === 'separator') return item
    if ('items' in item) return followMenu(item, parents)
    const path = [...parents, item.id]
    return { ...item, run: item.run && (() => findItem(latest(), path)?.run?.()) }
  }
  return menus.map(menu => followMenu(menu, []))
}

/**
 * Gives a window its commands. The menu bar, the window's own menus, the shortcuts and the command
 * palette all read them from the window manager, and they go when the component unmounts.
 *
 * The menus need no memo: the stored copy is replaced when what a person would see changes (a name,
 * a check mark, an unavailable command), and always runs the latest function.
 *
 * @example
 * ```tsx
 * useWindowMenu(windowId, [
 *   {
 *     id: 'go',
 *     label: 'Go',
 *     items: [
 *       { id: 'back', label: 'Back', keys: platformCommands.back, disabled: !canGoBack, run: goBack },
 *       'separator',
 *       { id: 'home', label: 'Home', keys: 'Shift+Mod+H', run: goHome },
 *     ],
 *   },
 * ])
 * ```
 */
export function useWindowMenu(windowId: string, menus: WindowMenus) {
  const setWindowMenus = useWindowManager(state => state.setWindowMenus)

  const menusRef = useRef(menus)
  menusRef.current = menus

  // Everything but the functions, which only count as there or not.
  const shown = JSON.stringify(menus, (_key, value: unknown) =>
    typeof value === 'function' ? true : value
  )

  useEffect(() => {
    setWindowMenus(
      windowId,
      withLatestCommands(menusRef.current, () => menusRef.current)
    )
  }, [windowId, shown, setWindowMenus])

  useEffect(() => () => setWindowMenus(windowId, []), [windowId, setWindowMenus])
}
