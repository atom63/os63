import { Os63DesktopShell } from '@/components/os63-desktop-shell'
import { createFileRoute } from '@tanstack/react-router'

function IndexRoute() {
  return <Os63DesktopShell />
}

export const Route = createFileRoute('/')({
  component: IndexRoute,
})
