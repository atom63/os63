import { type IconName, Icons } from '@atom63/icons/icons'
import { isCommandAvailable, listAppCommands } from '@atom63/ui-react/desktop'
import { useMemo } from 'react'
import type { SearchItem } from '../../../core/search-items'
import { useOs63 } from '../../../provider'
import {
  getRecentDocumentIcon,
  getRecentDocumentLaunchProps,
  resolveAppPreview,
  useRecentApps,
  useRecentDocuments,
  useWindowManager,
  type WindowMenus,
} from '../../../windowing'
import { AppsIcon } from '../apps/apps-icon'
import { resolveAppIconName } from '../apps/utils'

const RECENT = 'Recent'

function Glyph({ name }: { name: IconName }) {
  const Icon = Icons[name]
  return <Icon aria-hidden className="size-4" />
}

/** Everything Spotlight can find, in the order its headings are listed, and what was used last. */
export function useSpotlightItems(menus: WindowMenus) {
  const { getSearchItems, theme, themeBehavior } = useOs63()
  const isMac = themeBehavior.launcher.variant === 'dock'
  const launchApp = useWindowManager(state => state.launchApp)
  const toggleOverview = useWindowManager(state => state.toggleOverview)
  const apps = useWindowManager(state => state.apps)
  const recentApps = useRecentApps()
  const recentDocuments = useRecentDocuments()

  return useMemo(() => {
    const appItems = [...apps.values()]
      .filter(app => !app.isHelper)
      .map((app): SearchItem => ({
        group: 'Applications',
        icon: <AppsIcon appId={app.id} iconName={resolveAppIconName(app.icon)} variant="search" />,
        id: `app-${app.id}`,
        keywords: app.description,
        onIntent: app.prefetch,
        onOpen: () => void launchApp(app.id),
        title: app.name,
      }))

    const documentItems = recentDocuments.map((document): SearchItem => {
      const app = apps.get(document.appId)
      const props = getRecentDocumentLaunchProps(document)
      return {
        detail: app?.name,
        group: RECENT,
        icon: <Glyph name={getRecentDocumentIcon(document)} />,
        id: `recent-${document.id}`,
        onIntent: app?.prefetch,
        onOpen: () => void launchApp(document.appId, props),
        title: resolveAppPreview(app, props).title,
      }
    })

    const commandItems = listAppCommands(menus)
      .filter(isCommandAvailable)
      .map(({ id, keys, label, path, run }): SearchItem => ({
        detail: path.join(' › '),
        group: 'Commands',
        icon: <Glyph name="appWindow" />,
        id: `command-${[...path, id].join('-')}`,
        keys,
        onOpen: () => run?.(),
        title: label,
      }))
    if (theme) {
      const isDark = theme.theme === 'dark'
      commandItems.push({
        group: 'Commands',
        icon: <Glyph name={isDark ? 'sunDuotone' : 'moonDuotone'} />,
        id: 'toggle-theme',
        keywords: 'theme dark light mode appearance',
        onOpen: () => theme.setTheme(isDark ? 'light' : 'dark'),
        title: `Switch to ${isDark ? 'Light' : 'Dark'} Mode`,
      })
    }
    commandItems.push({
      group: 'Commands',
      icon: <Glyph name="layoutGrid" />,
      id: 'window-overview',
      keywords: 'expose window overview mission control task view',
      onOpen: toggleOverview,
      title: isMac ? 'Mission Control' : 'Task View',
    })

    return {
      items: [...appItems, ...(getSearchItems?.() ?? []), ...commandItems],
      // Only listed as what was used last: a search finds documents where they are kept now.
      recentItems: [
        ...documentItems.slice(0, 4),
        ...recentApps
          .slice(0, 4)
          .flatMap(({ appId }) => appItems.find(({ id }) => id === `app-${appId}`) ?? []),
      ],
    }
  }, [
    apps,
    getSearchItems,
    isMac,
    launchApp,
    menus,
    recentApps,
    recentDocuments,
    theme,
    toggleOverview,
  ])
}
