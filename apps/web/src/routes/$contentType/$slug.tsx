import { Os63DesktopShell } from '@/components/os63-desktop-shell'
import { resolveAppRouteLaunch } from '@/config/app-route-launch'
import { createFileRoute } from '@tanstack/react-router'
import { useMemo } from 'react'

function ContentAliasRoute() {
  const { contentType, slug } = Route.useParams()
  const search = Route.useSearch()
  const routeLaunch = useMemo(
    () => resolveAppRouteLaunch(`/${contentType}/${slug}`, search),
    [contentType, search, slug]
  )

  return <Os63DesktopShell routeLaunch={routeLaunch} />
}

export const Route = createFileRoute('/$contentType/$slug')({
  component: ContentAliasRoute,
  validateSearch: search => search,
})
