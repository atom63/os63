import { useEffect, useRef, useState } from 'react'
import { getRecentDocumentLaunchProps, useWindowManager } from '../../../../windowing'
import type { AppDefinition, LaunchOriginRect } from '../../../../windowing/core/types'
import type { AppsLauncherProps } from '../apps-launcher'
import { findApps } from '../utils'
import { getRecentItems, type RecentItem } from './recent-items'

export function useStartMenu({
  apps,
  isOpen,
  onClose,
  onLaunchApp,
  recentApps = [],
  recentDocuments = [],
}: AppsLauncherProps) {
  const [query, setQuery] = useState('')
  const launchWithProps = useWindowManager(state => state.launchApp)
  const searchInputRef = useRef<HTMLInputElement>(null)
  const hasLaunched = useRef(false)

  useEffect(() => {
    if (!isOpen) {
      setQuery('')
      return
    }

    hasLaunched.current = false
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
        return
      }

      // Opening the menu leaves the focus alone (#190). The first letter typed moves it into the search
      // field and goes in there, unless it is typed in another field or is part of a shortcut.
      const input = searchInputRef.current
      const active = document.activeElement
      if (
        !input ||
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
      setQuery(current => current + event.key)
      input.focus()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  const isSearching = query.trim() !== ''
  const matches = findApps(apps, query)
  const pinned = matches.filter(app => app.isPinned)
  const unpinned = matches.filter(app => !app.isPinned)
  // A pinned app leads the results, and Enter opens the first.
  const results = [...pinned, ...unpinned]
  const all = { apps: matches, title: 'All' }
  const top = isSearching
    ? { apps: results, title: 'Apps' }
    : pinned.length > 0
      ? { apps: pinned, title: 'Pinned' }
      : all
  // With every app pinned, the list of all apps would only repeat the section.
  const rest = !isSearching && pinned.length > 0 && unpinned.length > 0 ? all : null

  const launch = (app: AppDefinition, launchOrigin?: LaunchOriginRect) => {
    // On its way out, the menu is still there for a moment.
    if (hasLaunched.current) return
    hasLaunched.current = true
    app.prefetch?.()
    onLaunchApp(app.id, launchOrigin)
    onClose()
  }

  return {
    isNothingFound: matches.length === 0,
    isSearching,
    launchRecent: ({ app, document }: RecentItem, launchOrigin?: LaunchOriginRect) => {
      if (!document) return launch(app, launchOrigin)
      if (hasLaunched.current) return
      hasLaunched.current = true
      void launchWithProps(app.id, getRecentDocumentLaunchProps(document), { launchOrigin })
      onClose()
    },
    launch,
    /** Enter opens the first app the menu shows. */
    openFirst: () => {
      const first = results[0]
      if (isSearching && first) launch(first)
    },
    query,
    recentItems: getRecentItems(apps, recentApps, recentDocuments),
    rest,
    searchInputRef,
    setQuery,
    top,
  }
}
