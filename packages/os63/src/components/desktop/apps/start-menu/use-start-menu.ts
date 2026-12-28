import { useEffect, useRef, useState } from 'react'
import type { AppDefinition, LaunchOriginRect } from '../../../../windowing/core/types'
import type { AppsLauncherProps } from '../apps-launcher'
import { findApps } from '../utils'

export function useStartMenu({
  apps,
  isOpen,
  onClose,
  onLaunchApp,
  recentApps = [],
  recentDocuments = [],
}: AppsLauncherProps) {
  const [query, setQuery] = useState('')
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
  const found = findApps(apps, query)
  const pinned = found.filter(app => app.isPinned)
  // With every app pinned, the list of all apps would only repeat the section.
  const hasPinned = pinned.length > 0 && pinned.length < found.length
  const sections = [
    { apps: hasPinned ? pinned : [], title: 'Pinned' },
    { apps: found, title: 'All apps' },
  ].filter(section => section.apps.length > 0)

  const launch = (app: AppDefinition, launchOrigin?: LaunchOriginRect) => {
    // On its way out, the menu is still there for a moment.
    if (hasLaunched.current) return
    hasLaunched.current = true
    app.prefetch?.()
    onLaunchApp(app.id, launchOrigin)
    onClose()
  }

  return {
    isNothingFound: found.length === 0,
    isSearching,
    launchDocument: (appId: string) => {
      onLaunchApp(appId)
      onClose()
    },
    launch,
    /** Enter opens the first app the menu shows. */
    openFirst: () => {
      const first = sections[0]?.apps[0]
      if (isSearching && first) launch(first)
    },
    query,
    recommendedApps: recentApps
      .map(recent => apps.find(app => app.id === recent.appId))
      .filter(app => app !== undefined)
      .slice(0, 3),
    recommendedDocuments: recentDocuments.slice(0, 3),
    searchInputRef,
    sections,
    setQuery,
  }
}
