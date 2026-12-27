import { Os63DesktopShell } from '@/components/os63-desktop-shell'
import { resolveAppRouteLaunch } from '@/config/app-route-launch'
import { createFileRoute } from '@tanstack/react-router'
import { useMemo } from 'react'

function AppRoute() {
  const { appId } = Route.useParams()
  const search = Route.useSearch()
  const routeLaunch = useMemo(() => resolveAppRouteLaunch(`/${appId}`, search), [appId, search])

  return <Os63DesktopShell routeLaunch={routeLaunch} />
}

export const Route = createFileRoute('/$appId')({
  component: AppRoute,
  validateSearch: search => search,
})
