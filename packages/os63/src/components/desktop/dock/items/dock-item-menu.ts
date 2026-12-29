import type { AppMenuItem } from '@atom63/ui-react/desktop'
import {
  getRecentDocumentLaunchProps,
  type LaunchOriginRect,
  resolveWindowPreview,
  useWindowManager,
} from '../../../../windowing'
import type { OsLauncherBehavior } from '../../../../windowing/core/os-theme'
import { useMadeOf } from '../../../made-of/made-of-store'

const MAX_RECENTS = 5

export const showWindow = (windowId: string) => useWindowManager.getState().focusWindow(windowId)

interface DockItemMenuOptions {
  appId: string
  getLaunchOrigin: () => LaunchOriginRect | undefined
  launch: () => void
  variant: OsLauncherBehavior['variant']
}

/** What an app's menu offers: its windows, what it had open lately, and the app itself. */
export function getDockItemMenu({
  appId,
  getLaunchOrigin,
  launch,
  variant,
}: DockItemMenuOptions): AppMenuItem[] {
  const state = useWindowManager.getState()
  const app = state.apps.get(appId)
  if (!app) return []

  const windows = [...state.windows.values()]
    .filter(window => window.appId === appId)
    .sort((a, b) => b.zIndex - a.zIndex)
  const isRunning = windows.length > 0
  const hasWindowInSight = windows.some(window => window.state !== 'minimized')
  const isPinned = app.isPinned ?? false
  const togglePinned = () => state.setAppPinned(appId, !isPinned)

  const windowRows = windows.map(window => ({
    checked: window.id === state.focusedWindowId,
    id: window.id,
    label: resolveWindowPreview(app, window).title,
    run: () => showWindow(window.id),
  }))
  const recentRows = state.recentDocuments
    .filter(document => document.appId === appId)
    .slice(0, MAX_RECENTS)
    .map(document => ({
      id: document.id,
      label: document.title,
      run: () => {
        const launchOrigin = getLaunchOrigin()
        state.launchApp(appId, getRecentDocumentLaunchProps(document), { launchOrigin })
      },
    }))
  const showAll = {
    id: 'show-all',
    label: 'Show All Windows',
    run: () => state.openOverview(appId),
  }
  const quit = {
    id: 'quit',
    label: `Quit ${app.name}`,
    run: () => {
      for (const window of windows) state.closeWindow(window.id)
    },
  }
  const [windowInFront] = windows
  // The Mac has it in the Window menu, which Windows does not have.
  const showComponents: AppMenuItem[] =
    variant === 'taskbar' && windowInFront
      ? [
          {
            id: 'made-of',
            label: 'Show Components',
            run: () => {
              showWindow(windowInFront.id)
              useMadeOf.getState().open(windowInFront.id)
            },
          },
        ]
      : []
  const openApp = { id: 'open', label: 'Open', run: launch }
  const pinRow: AppMenuItem =
    variant === 'taskbar'
      ? {
          id: 'pin',
          label: isPinned ? 'Unpin from Taskbar' : 'Pin to Taskbar',
          run: togglePinned,
        }
      : {
          id: 'options',
          items: [{ checked: isPinned, id: 'pin', label: 'Keep in Dock', run: togglePinned }],
          label: 'Options',
        }

  const groups: AppMenuItem[][] = [
    windowRows,
    recentRows,
    showComponents,
    [pinRow],
    isRunning ? (hasWindowInSight ? [showAll] : []) : [openApp],
    isRunning ? [quit] : [],
  ]
  return groups
    .filter(group => group.length > 0)
    .flatMap((group, index) => (index === 0 ? group : ['separator' as const, ...group]))
}
