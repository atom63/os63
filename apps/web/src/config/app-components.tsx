import { AboutSystemApp } from '@atom63/os63/about'
import type { AppDefinition } from '@atom63/os63/windowing/types'
import { lazy, Suspense, type ComponentType } from 'react'
import { resolveAppId, type AppId } from './apps.metadata'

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

function createLazyAppComponent(appId: AppId, label: string, load: AppLoader): AppComponent {
  const cached = appComponentCache.get(appId)
  if (cached) {
    return cached
  }

  appLoaders.set(appId, load)

  const LazyComponent = lazy(load) as ComponentType<Record<string, unknown>>
  const WrappedComponent = (props: Record<string, unknown>) => (
    <Suspense fallback={<AppLoadingFallback label={label} />}>
      <LazyComponent {...props} />
    </Suspense>
  )

  appComponentCache.set(appId, WrappedComponent)
  return WrappedComponent
}

export function prefetchAppComponent(appId: string): void {
  const resolvedAppId = resolveAppId(appId)
  if (!resolvedAppId) {
    return
  }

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

export const appComponents = {
  'about-system': AboutSystemApp,
  'agent-chat': createLazyAppComponent('agent-chat', 'Agent Chat', () =>
    import('@/os/apps/agent').then(module => ({
      default: module.AgentChatApp as AppComponent,
    }))
  ),
  slides: createLazyAppComponent('slides', 'Slides', () =>
    import('@/os/apps/slides').then(module => ({
      default: module.SlidesApp as AppComponent,
    }))
  ),
  settings: createLazyAppComponent('settings', 'Settings', () =>
    import('@/os/apps/settings').then(module => ({
      default: module.SettingsApp as AppComponent,
    }))
  ),
  halftone: createLazyAppComponent('halftone', 'Halftone Studio', () =>
    import('@/os/apps/halftone').then(module => ({
      default: module.HalftoneApp as AppComponent,
    }))
  ),
  finder: createLazyAppComponent('finder', 'Finder', () =>
    import('@/os/apps/finder').then(module => ({
      default: module.FinderApp as AppComponent,
    }))
  ),
  calculator: createLazyAppComponent('calculator', 'Calculator', () =>
    import('@/os/apps/calculator').then(module => ({
      default: module.CalculatorApp as AppComponent,
    }))
  ),
  notes: createLazyAppComponent('notes', 'Notes', () =>
    import('@/os/apps/notes').then(module => ({
      default: module.NotesApp as AppComponent,
    }))
  ),
  'mdx-viewer': createLazyAppComponent('mdx-viewer', 'Markdown Viewer', () =>
    import('@/os/apps/markdown-viewer').then(module => ({
      default: module.MarkdownViewerApp as AppComponent,
    }))
  ),
  preview: createLazyAppComponent('preview', 'Preview', () =>
    import('@/os/apps/picture-viewer').then(module => ({
      default: module.PictureViewer as AppComponent,
    }))
  ),
  document: createLazyAppComponent('document', 'Document Viewer', () =>
    import('@/os/apps/document-viewer').then(module => ({
      default: module.DocumentViewer as AppComponent,
    }))
  ),
} as const satisfies Record<AppId, AppComponent>
