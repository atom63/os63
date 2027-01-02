import { AboutApp } from '@/os/apps/about/about-app'
import { AppWindowSkeleton } from '@/os/apps/common/app-window-skeleton'
import { TWO_COLUMN_WIDTH } from '@/os/apps/settings/two-column-width'
import type { AppDefinition } from '@atom63/os63/windowing/types'
import { lazy, type ReactNode, Suspense, type ComponentType, useState } from 'react'
import { type AppId, isAppPutAway, resolveAppId } from './apps.metadata'

type AppComponent = AppDefinition['component']
type AppLoader = () => Promise<{ default: AppComponent }>

const appComponentCache = new Map<AppId, AppComponent>()
const appLoaders = new Map<AppId, AppLoader>()

function AppLoadingFallback({ label }: { label: string }) {
  return (
    <div className="bg-background flex h-full items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="border-muted-foreground/20 border-t-muted-foreground size-8 animate-spin rounded-full border-2" />
        <p className="text-muted-foreground text-sm">Loading {label}...</p>
      </div>
    </div>
  )
}

type AppProps = Record<string, unknown>

/** An app in a file of its own. Once that file is here, the app is in its window from the first frame. */
export function createLazyAppComponent(
  appId: AppId,
  load: AppLoader,
  renderFallback: (props: AppProps) => ReactNode
): AppComponent {
  const cached = appComponentCache.get(appId)
  if (cached) {
    return cached
  }

  let loaded: ComponentType<AppProps> | undefined
  const loadOnce: AppLoader = async () => {
    const module = await load()
    loaded = module.default as ComponentType<AppProps>
    return module
  }
  appLoaders.set(appId, loadOnce)

  const LazyComponent = lazy(loadOnce) as ComponentType<AppProps>
  const WrappedComponent = (props: AppProps) => {
    // A window keeps the one it opened with, so an app that arrives does not start over.
    const [Component] = useState(() => loaded ?? LazyComponent)
    return (
      <Suspense fallback={renderFallback(props)}>
        <Component {...props} />
      </Suspense>
    )
  }

  appComponentCache.set(appId, WrappedComponent)
  return WrappedComponent
}

/**
 * Gets the apps people can open once the desktop is there. A window then has its bar, tools and sidebar
 * from the start; what is large in an app (the editor, the PDF reader) still waits until it is used.
 */
export async function preloadApps(): Promise<void> {
  const loads = [...appLoaders].filter(([id]) => !isAppPutAway(id)).map(([, load]) => load())
  // Without a network an app asks for its file again when it is opened.
  await Promise.allSettled(loads)
}

export function prefetchAppComponent(appId: string): void {
  const resolvedAppId = resolveAppId(appId)
  if (!resolvedAppId) {
    return
  }

  // Notes opens without its editor, which is on its way as soon as the pointer is on the app.
  if (resolvedAppId === 'notes') void import('@/os/apps/notes/components/note-editor')
  const loader = appLoaders.get(resolvedAppId)
  if (loader) {
    void loader()
  }
}

export function selectLikelyAppIdsForPrefetch(appIds: readonly string[]): string[] {
  const seen = new Set<string>()
  const selected: string[] = []
  for (const appId of appIds) {
    if (!appId || seen.has(appId)) {
      continue
    }
    seen.add(appId)
    selected.push(appId)
    if (selected.length >= 3) {
      break
    }
  }
  return selected
}

const renderSpinner = (label: string) => () => <AppLoadingFallback label={label} />

export const appComponents = {
  'about-system': AboutApp,
  'agent-chat': createLazyAppComponent(
    'agent-chat',
    () =>
      import('@/os/apps/agent').then(module => ({ default: module.AgentChatApp as AppComponent })),
    renderSpinner('Agent Chat')
  ),
  slides: createLazyAppComponent(
    'slides',
    () =>
      import('@/os/apps/slides').then(module => ({ default: module.SlidesApp as AppComponent })),
    renderSpinner('Slides')
  ),
  settings: createLazyAppComponent(
    'settings',
    () =>
      import('@/os/apps/settings').then(module => ({
        default: module.SettingsApp as AppComponent,
      })),
    () => <AppWindowSkeleton hasSidebar hasTools={false} sidebarFrom={TWO_COLUMN_WIDTH} />
  ),
  halftone: createLazyAppComponent(
    'halftone',
    () =>
      import('@/os/apps/halftone').then(module => ({
        default: module.HalftoneApp as AppComponent,
      })),
    renderSpinner('Halftone Studio')
  ),
  finder: createLazyAppComponent(
    'finder',
    () =>
      import('@/os/apps/finder').then(module => ({ default: module.FinderApp as AppComponent })),
    () => <AppWindowSkeleton hasSidebar hasTools />
  ),
  calculator: createLazyAppComponent(
    'calculator',
    () =>
      import('@/os/apps/calculator').then(module => ({
        default: module.CalculatorApp as AppComponent,
      })),
    renderSpinner('Calculator')
  ),
  notes: createLazyAppComponent(
    'notes',
    () => import('@/os/apps/notes').then(module => ({ default: module.NotesApp as AppComponent })),
    () => <AppWindowSkeleton hasSidebar hasTools />
  ),
  preview: createLazyAppComponent(
    'preview',
    () =>
      import('@/os/apps/preview').then(module => ({ default: module.PreviewApp as AppComponent })),
    ({ src }) => <AppWindowSkeleton hasSidebar={Boolean(src)} hasTools />
  ),
} as const satisfies Record<AppId, AppComponent>
