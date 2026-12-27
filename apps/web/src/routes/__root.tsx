import { Toaster } from '@/components/sonner'
import { ThemeProvider } from '@/contexts/theme-context'
import { useAppUpdate } from '@/hooks/use-app-update'
import { useDebugMode } from '@/hooks/use-debug-mode'
import { usePersonalizationSync } from '@/hooks/use-personalization-sync'
import { useDevToolsOn } from '@atom63/dev'
import { createRootRoute, Outlet } from '@tanstack/react-router'
import { Analytics } from '@vercel/analytics/react'
import { lazy, Suspense } from 'react'

const DevTools = lazy(() => import('@/components/dev/dev-tools'))

/** Downloads the debug tools only once one is on (Settings > Debug, or its shortcut). */
function DebugTools() {
  return useDevToolsOn() ? (
    <Suspense fallback={null}>
      <DevTools />
    </Suspense>
  ) : null
}

function GlobalHooks() {
  useDebugMode()
  useAppUpdate()
  usePersonalizationSync()
  return null
}

function RootComponent() {
  return (
    <ThemeProvider>
      <GlobalHooks />
      <DebugTools />
      <Outlet />
      <Toaster closeButton={false} />
      <Analytics />
    </ThemeProvider>
  )
}

export const Route = createRootRoute({
  component: RootComponent,
})
