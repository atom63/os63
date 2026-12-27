import type { AppDefinition, AppPreviewMetadata, Window } from './types'

function getStringProp(props: Record<string, unknown>, key: string): string | undefined {
  const value = props[key]
  return typeof value === 'string' && value.length > 0 ? value : undefined
}

function getWindowAppProps(window: Window): Record<string, unknown> {
  const props = window.metadata.appProps
  return props && typeof props === 'object' && !Array.isArray(props)
    ? (props as Record<string, unknown>)
    : {}
}

export function resolveAppPreview(
  app: AppDefinition | undefined,
  props: Record<string, unknown> = {}
): AppPreviewMetadata {
  const title =
    app?.preview?.getTitle?.(props) ?? getStringProp(props, 'title') ?? app?.name ?? 'App'
  const subtitle = app?.preview?.getSubtitle?.(props) ?? app?.description
  const icon = app?.preview?.getIcon?.(props) ?? app?.icon
  const thumbnail = app?.preview?.getThumbnail?.(props)

  return {
    title,
    ...(subtitle ? { subtitle } : {}),
    ...(icon ? { icon } : {}),
    ...(thumbnail ? { thumbnail } : {}),
  }
}

export function resolveWindowPreview(
  app: AppDefinition | undefined,
  window: Window
): AppPreviewMetadata {
  const props = getWindowAppProps(window)
  const preview = resolveAppPreview(app, props)

  return {
    ...preview,
    title: preview.title || window.title,
    subtitle: preview.subtitle ?? app?.name ?? window.appId,
  }
}
