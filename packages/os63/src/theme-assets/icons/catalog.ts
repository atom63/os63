import type { IconAsset, IconStyle, IconSystem } from './types'

export const APP_ICON_ASSETS: Partial<Record<string, IconAsset>> = {
  'about-system': { appId: 'about-system', src: 'about-system' },
  'agent-chat': { appId: 'agent-chat', src: 'agent-chat' },
  apps: { appId: 'apps', src: 'gallery' },
  calculator: { appId: 'calculator', src: 'calculator' },
  document: { appId: 'document', src: 'document' },
  finder: { appId: 'finder', src: 'finder' },
  gallery: { appId: 'gallery', src: 'gallery' },
  halftone: { appId: 'halftone', src: 'halftone' },
  notes: { appId: 'notes', src: 'notes' },
  preview: { appId: 'preview', src: 'preview' },
  settings: { appId: 'settings', src: 'settings' },
  slides: { appId: 'slides', src: 'slides' },
  'start-menu': { appId: 'start-menu', src: 'gallery' },
  'task-view': { appId: 'task-view', src: 'task-view' },
  trash: { appId: 'trash', src: 'trash' },
  'trash-full': { appId: 'trash-full', src: 'trash-full' },
}

export function resolveIconSrc(
  icon: IconAsset,
  options: { size?: number; basePath?: string; style?: IconStyle; system?: IconSystem } = {}
): string {
  const { size = 128, basePath = '/icons', style = 'vivid', system = 'macos' } = options
  const set = style === 'vivid' ? system : `${system}-${style}`
  return `${basePath}/${set}/${icon.src}-${size}.webp`
}
