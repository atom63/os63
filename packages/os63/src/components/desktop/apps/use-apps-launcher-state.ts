import { useEffect, useMemo, useRef, useState } from 'react'
import { getElementLaunchOrigin } from '../../../windowing'
import type { OsAppCenterBehavior } from '../../../windowing/core/os-theme'
import type {
  AppCategory,
  AppDefinition,
  LaunchOriginRect,
  RecentAppEntry,
  RecentDocumentEntry,
} from '../../../windowing/core/types'
import { CATEGORY_LABELS } from './constants'

interface UseAppsLauncherStateOptions {
  apps: AppDefinition[]
  behavior: OsAppCenterBehavior
  isOpen: boolean
  onClose: () => void
  onLaunchApp: (appId: string, launchOrigin?: LaunchOriginRect) => void
  recentApps?: RecentAppEntry[]
  recentDocuments?: RecentDocumentEntry[]
}

export function useAppsLauncherState({
  apps,
  behavior,
  isOpen,
  onClose,
  onLaunchApp,
  recentApps = [],
  recentDocuments = [],
}: UseAppsLauncherStateOptions) {
  const [query, setQuery] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)
  const isStartMenu = behavior.variant === 'start-menu'

  useEffect(() => {
    if (!isOpen) {
      setQuery('')
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen || !isStartMenu) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }

      // Type-to-search without stealing focus on open (#190): opening the menu
      // leaves focus alone; the first printable keystroke moves focus into the
      // search field and seeds it with that character, so subsequent keys land
      // in the input. Ignore when search is off, the input is already focused,
      // focus is in another field, or a modifier/non-printable key is pressed.
      if (!behavior.showSearch) {
        return
      }
      const input = searchInputRef.current
      const active = document.activeElement
      if (
        !input ||
        active === input ||
        active instanceof HTMLInputElement ||
        active instanceof HTMLTextAreaElement ||
        event.key.length !== 1 ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return
      }

      event.preventDefault()
      setQuery(prev => prev + event.key)
      input.focus()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [behavior.showSearch, isOpen, isStartMenu, onClose])

  const normalizedQuery = query.trim().toLowerCase()
  const sortedApps = useMemo(() => [...apps].sort((a, b) => a.name.localeCompare(b.name)), [apps])

  const filteredApps = useMemo(() => {
    if (!normalizedQuery) {
      return sortedApps
    }

    return sortedApps.filter(app =>
      [app.name, app.description, app.category].some(value =>
        value?.toLowerCase().includes(normalizedQuery)
      )
    )
  }, [normalizedQuery, sortedApps])

  const pinnedApps = filteredApps.filter(app => app.isPinned)

  const categoryGroups = useMemo(() => {
    const groups = new Map<AppCategory, AppDefinition[]>()
    for (const app of filteredApps) {
      const category = app.category ?? 'utility'
      groups.set(category, [...(groups.get(category) ?? []), app])
    }
    return [...groups.entries()].sort(([a], [b]) =>
      CATEGORY_LABELS[a].localeCompare(CATEGORY_LABELS[b])
    )
  }, [filteredApps])

  const recommendedApps = recentApps
    .map(recent => apps.find(app => app.id === recent.appId))
    .filter((app): app is AppDefinition => !!app)
    .slice(0, 3)

  const recommendedDocuments = recentDocuments.slice(0, 3)

  const primaryApps = behavior.showPinned && pinnedApps.length > 0 ? pinnedApps : filteredApps
  // With every app pinned, the list of all apps would only repeat the section.
  const showPinnedSection =
    behavior.showPinned && !(behavior.showAllApps && primaryApps.length === filteredApps.length)

  const handleLaunch = (app: AppDefinition, launchOrigin?: LaunchOriginRect) => {
    app.prefetch?.()
    onLaunchApp(app.id, launchOrigin)
    onClose()
  }

  // Enter in the search field opens the first result in the order the panel
  // shows it: the pinned section leads when it is on, otherwise the all-apps
  // list. Recommended items ignore the query, so they never count.
  const firstResult = showPinnedSection
    ? primaryApps[0]
    : behavior.showAllApps
      ? behavior.defaultView === 'category'
        ? categoryGroups[0]?.[1][0]
        : filteredApps[0]
      : undefined

  const handleSearchSubmit = () => {
    if (normalizedQuery && firstResult) {
      handleLaunch(firstResult)
    }
  }

  const handleLaunchFromEvent = (
    app: AppDefinition,
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    handleLaunch(app, getElementLaunchOrigin(event.currentTarget, 'app-center'))
  }

  const handleLaunchDocument = (appId: string) => {
    onLaunchApp(appId)
    onClose()
  }

  return {
    categoryGroups,
    filteredApps,
    handleLaunch,
    handleLaunchDocument,
    handleLaunchFromEvent,
    handleSearchSubmit,
    isStartMenu,
    primaryApps,
    query,
    recommendedApps,
    recommendedDocuments,
    searchInputRef,
    setQuery,
    showPinnedSection,
  }
}
