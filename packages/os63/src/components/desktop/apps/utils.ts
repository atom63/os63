import type { IconName } from '@atom63/icons/icons'
import { findItems } from '../../../core/search-items'
import type { AppDefinition } from '../../../windowing/core/types'

export function resolveAppIconName(icon: AppDefinition['icon']): IconName {
  return (typeof icon === 'string' ? icon : 'appWindow') as IconName
}

/** The apps by name, or what a query finds with the best fit first. */
export function findApps(apps: readonly AppDefinition[], query: string): AppDefinition[] {
  const byName = [...apps].sort((a, b) => a.name.localeCompare(b.name))
  if (!query.trim()) return byName
  const items = byName.map(app => ({
    app,
    keywords: `${app.description ?? ''} ${app.category ?? ''}`,
    title: app.name,
  }))
  return findItems(items, query).map(({ app }) => app)
}
