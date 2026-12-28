import type { IconAsset, IconStyle } from './types'

export const APP_ICON_ASSETS: Partial<Record<string, IconAsset>> = {
  'about-system': { appId: 'about-system', src: 'about-system', platform: 'macos' },
  'agent-chat': { appId: 'agent-chat', src: 'agent-chat', platform: 'macos' },
  apps: { appId: 'apps', src: 'gallery', platform: 'macos' },
  calculator: { appId: 'calculator', src: 'calculator', platform: 'macos' },
  document: { appId: 'document', src: 'document', platform: 'macos' },
  'mdx-viewer': { appId: 'mdx-viewer', src: 'document', platform: 'macos' },
  finder: { appId: 'finder', src: 'finder', platform: 'macos' },
  gallery: { appId: 'gallery', src: 'gallery', platform: 'macos' },
  halftone: { appId: 'halftone', src: 'halftone', platform: 'macos' },
  notes: { appId: 'notes', src: 'notes', platform: 'macos' },
  preview: { appId: 'preview', src: 'preview', platform: 'macos' },
  settings: { appId: 'settings', src: 'settings', platform: 'macos' },
  slides: { appId: 'slides', src: 'slides', platform: 'macos' },
  'start-menu': { appId: 'start-menu', src: 'gallery', platform: 'macos' },
  'task-view': { appId: 'task-view', src: 'task-view', platform: 'macos' },
  trash: { appId: 'trash', src: 'trash', platform: 'macos' },
  'trash-full': { appId: 'trash-full', src: 'trash-full', platform: 'macos' },
}

export function resolveIconSrc(
  icon: IconAsset,
  options: { size?: number; basePath?: string; style?: IconStyle } = {}
): string {
  const { size = 128, basePath = '/icons', style = 'vivid' } = options
  const set = style === 'vivid' ? icon.platform : `${icon.platform}-${style}`
  return `${basePath}/${set}/${icon.src}-${size}.webp`
}
