import type { AppMenuItem } from '@atom63/ui-react/desktop'
import {
  type AppWindowRow,
  getRecentDocumentLaunchProps,
  type RecentAppEntry,
  type RecentDocumentEntry,
  resolveAppPreview,
  useWindowManager,
  type Window,
  type WindowMenus,
} from '../../windowing'
import { useMadeOf } from '../made-of/made-of-store'

const MAX_RECENTS = 5

const manager = () => useWindowManager.getState()

/** Joins the groups that have rows with a line between them. */
function joinGroups(groups: readonly AppMenuItem[][]): AppMenuItem[] {
  return groups
    .filter(group => group.length > 0)
    .flatMap((group, index) => (index === 0 ? group : ['separator' as const, ...group]))
}

interface SystemMenuOptions {
  lock: () => void
  recentApps: readonly RecentAppEntry[]
  recentDocuments: readonly RecentDocumentEntry[]
  restart: () => void
}

/** The menu under the logo: the system itself, whatever app is in front. */
export function getSystemMenu({
  lock,
  recentApps,
  recentDocuments,
  restart,
}: SystemMenuOptions): AppMenuItem[] {
  const appRows = recentApps.slice(0, MAX_RECENTS).map(({ appId, name }) => ({
    id: `app-${appId}`,
    label: name,
    run: () => void manager().launchApp(appId),
  }))
  const documentRows = recentDocuments.slice(0, MAX_RECENTS).map(document => {
    const props = getRecentDocumentLaunchProps(document)
    return {
      id: `document-${document.id}`,
      label: resolveAppPreview(manager().getApp(document.appId), props).title || document.title,
      run: () => void manager().launchApp(document.appId, props),
    }
  })
  const hasRecents = appRows.length + documentRows.length > 0

  return joinGroups([
    [
      {
        id: 'about',
        label: 'About This System',
        run: () => void manager().launchApp('about-system'),
      },
    ],
    [
      {
        id: 'settings',
        keys: 'Mod+,',
        label: 'System Settings…',
        run: () => void manager().launchApp('settings'),
      },
      { id: 'mission-control', label: 'Mission Control', run: () => manager().toggleOverview() },
    ],
    [
      {
        id: 'recent-items',
        items: joinGroups([
          appRows,
          documentRows,
          [
            {
              disabled: !hasRecents,
              id: 'clear',
              label: 'Clear Menu',
              run: () => manager().clearRecentItems(),
            },
          ],
        ]),
        label: 'Recent Items',
      },
    ],
    [{ id: 'restart', label: 'Restart', run: restart }],
    [{ id: 'lock', label: 'Lock Screen', run: lock }],
  ])
}

interface AppMenuOptions {
  appId: string
  appName: string
  hasHiddenWindows: boolean
  hasOtherVisibleApps: boolean
  /** The app that draws the desktop, which is always there. */
  isDesktopApp: boolean
  isVisible: boolean
  windowIds: readonly string[]
}

/** The menu under the app's name. */
export function getAppMenu(options: AppMenuOptions): AppMenuItem[] {
  const { appId, appName, windowIds } = options
  return joinGroups([
    [
      {
        disabled: !options.isVisible,
        id: 'hide',
        label: `Hide ${appName}`,
        run: () => manager().hideApp(appId),
      },
      {
        disabled: !options.hasOtherVisibleApps,
        id: 'hide-others',
        label: 'Hide Others',
        run: () => manager().hideOtherApps(appId),
      },
      {
        disabled: !options.hasHiddenWindows,
        id: 'show-all',
        label: 'Show All',
        run: () => manager().showHiddenApps(),
      },
    ],
    options.isDesktopApp
      ? []
      : [
          {
            id: 'quit',
            label: `Quit ${appName}`,
            run: () => {
              for (const windowId of windowIds) manager().closeWindow(windowId)
            },
          },
        ],
  ])
}

type WindowInFront = Pick<Window, 'id' | 'isMaximizable' | 'isMinimizable' | 'state'>

/** The menu every app has last: where its window goes, then all of its windows. */
export function getWindowMenu(
  window: WindowInFront | null,
  rows: readonly AppWindowRow[],
  isPhone = false
): WindowMenus[number] {
  const run = (act: (windowId: string) => void) => (window ? () => act(window.id) : undefined)
  const cannotResize = !window?.isMaximizable
  const isTiled = window?.state === 'maximized' || window?.state === 'snapped'
  const tile = (
    direction: Parameters<ReturnType<typeof manager>['snapWindow']>[1],
    label: string,
    keys?: string
  ): AppMenuItem => ({
    disabled: cannotResize,
    id: `tile-${direction}`,
    keys,
    label,
    run: run(id => manager().snapWindow(id, direction)),
  })

  // On a phone every window fills the screen, so there is nowhere to put one.
  const places: AppMenuItem[][] = [
    [
      {
        disabled: !window?.isMinimizable,
        id: 'minimize',
        label: 'Minimize',
        run: run(id => manager().minimizeWindow(id)),
      },
      {
        disabled: cannotResize,
        id: 'zoom',
        label: 'Zoom',
        run: run(id => manager().toggleMaximize(id)),
      },
      {
        disabled: window?.state !== 'normal',
        id: 'center',
        label: 'Center',
        run: run(id => manager().centerWindow(id)),
      },
    ],
    [
      {
        id: 'move-resize',
        items: [
          tile('left', 'Left', 'Mod+ArrowLeft'),
          tile('right', 'Right', 'Mod+ArrowRight'),
          tile('top', 'Top'),
          tile('bottom', 'Bottom'),
          'separator',
          tile('top-left', 'Top Left'),
          tile('top-right', 'Top Right'),
          tile('bottom-left', 'Bottom Left'),
          tile('bottom-right', 'Bottom Right'),
          'separator',
          {
            disabled: !isTiled,
            id: 'previous-size',
            label: 'Return to Previous Size',
            run: run(id => manager().restoreWindow(id)),
          },
        ],
        label: 'Move & Resize',
      },
    ],
  ]

  return {
    id: 'window',
    items: joinGroups([
      ...(isPhone ? [] : places),
      [
        {
          disabled: !window,
          id: 'made-of',
          label: 'Show Components',
          run: run(id => useMadeOf.getState().open(id)),
        },
      ],
      rows.map(({ id, isFocused, title }) => ({
        checked: isFocused,
        id: `window-${id}`,
        label: title,
        run: () => manager().focusWindow(id),
      })),
    ]),
    label: 'Window',
  }
}
