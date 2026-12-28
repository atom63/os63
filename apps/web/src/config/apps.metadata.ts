import type { IconName } from '@atom63/icons/icons'
import type { AppDefinition, SerializableLaunchProps } from '@atom63/os63/windowing/types'

export type AppMetadata = Omit<AppDefinition, 'component'>

const APP_ICONS = {
  'about-system': 'appInfo',
  'agent-chat': 'appAgentChat',
  calculator: 'appCalculator',
  document: 'appDocument',
  finder: 'appFinder',
  halftone: 'appGallery',
  markdown: 'appMdxViewer',
  gallery: 'appGallery',
  notes: 'appNotes',
  slides: 'appSlides',
  settings: 'appSettings',
} as const satisfies Record<string, IconName>

const restoreEmptySession = {
  restore: true,
  getLaunchProps: () => ({}),
} as const

function getStringProp(props: Record<string, unknown>, key: string): string | undefined {
  const value = props[key]
  return typeof value === 'string' ? value : undefined
}

function getPathBasename(path: string): string {
  const cleanPath = path.split('?').at(0)?.split('#').at(0) ?? path
  return cleanPath.split('/').filter(Boolean).at(-1) ?? cleanPath
}

function getDocumentTitle(props: Record<string, unknown>): string | undefined {
  const title = getStringProp(props, 'title')
  if (title) {
    return title
  }

  const src = getStringProp(props, 'src')
  return src ? getPathBasename(src) : undefined
}

function getMarkdownTitle(props: Record<string, unknown>): string | undefined {
  const title = getStringProp(props, 'title')
  if (title) {
    return title
  }

  const markdownUrl = getStringProp(props, 'markdownUrl')
  return markdownUrl ? getPathBasename(markdownUrl) : undefined
}

function getPreviewTitle(props: Record<string, unknown>): string | undefined {
  const title = getStringProp(props, 'title')
  if (title) {
    return title
  }

  const images = props.images
  if (!Array.isArray(images)) {
    return undefined
  }

  const firstImage = images.at(0)
  return typeof firstImage === 'string' ? getPathBasename(firstImage) : undefined
}

function getPreviewThumbnail(props: Record<string, unknown>): string | undefined {
  const images = props.images
  if (!Array.isArray(images)) {
    return undefined
  }

  const firstImage = images.at(0)
  return typeof firstImage === 'string' ? firstImage : undefined
}

function getDocumentLaunchProps(props: Record<string, unknown>): SerializableLaunchProps | null {
  const src = getStringProp(props, 'src')
  if (!src) {
    return null
  }

  const title = getStringProp(props, 'title')
  return title ? { src, title } : { src }
}

function getMarkdownLaunchProps(props: Record<string, unknown>): SerializableLaunchProps | null {
  const markdownUrl = getStringProp(props, 'markdownUrl')
  if (!markdownUrl) {
    return null
  }

  const title = getStringProp(props, 'title')
  const contentType = getStringProp(props, 'contentType')
  const contentSlug = getStringProp(props, 'contentSlug')

  return {
    markdownUrl,
    ...(title ? { title } : {}),
    ...(contentType ? { contentType } : {}),
    ...(contentSlug ? { contentSlug } : {}),
  }
}

function getSlidesLaunchProps(props: Record<string, unknown>): SerializableLaunchProps | null {
  const slug = getStringProp(props, 'slug')
  if (!slug) {
    return {}
  }

  const title = getStringProp(props, 'title')
  return {
    slug,
    ...(title ? { title } : {}),
  }
}

function getPreviewLaunchProps(props: Record<string, unknown>): SerializableLaunchProps | null {
  const images = props.images
  if (!Array.isArray(images)) {
    return null
  }

  const serializableImages = images.filter((image): image is string => typeof image === 'string')
  if (serializableImages.length === 0) {
    return null
  }

  const title = getStringProp(props, 'title')
  const initialIndex = props.initialIndex

  return {
    images: serializableImages,
    ...(typeof initialIndex === 'number' ? { initialIndex } : {}),
    ...(title ? { title } : {}),
  }
}

export const appMetadata = [
  {
    id: 'finder',
    name: 'Finder',
    icon: APP_ICONS.finder,
    description: 'Browse files and folders',
    category: 'system',
    defaultSize: { width: 900, height: 600 },
    minSize: { width: 500, height: 350 },
    session: restoreEmptySession,
    isSingleton: false,
    isPinned: true,
  },
  {
    id: 'about-system',
    name: 'About This System',
    icon: APP_ICONS['about-system'],
    description: 'System information and OS63 details',
    category: 'system',
    defaultSize: { width: 520, height: 380 },
    minSize: { width: 420, height: 340 },
    maxSize: { width: 620, height: 460 },
    defaultPosition: 'center',
    isMaximizable: false,
    isHelper: true,
    isPinned: false,
    isResizable: false,
    session: restoreEmptySession,
    isSingleton: true,
  },
  {
    id: 'agent-chat',
    name: 'Agent Chat',
    icon: APP_ICONS['agent-chat'],
    description: 'Ask the OS63 assistant',
    category: 'system',
    defaultSize: { width: 500, height: 700 },
    minSize: { width: 384, height: 256 },
    isSingleton: true,
    isPinned: true,
  },
  {
    id: 'slides',
    name: 'Slides',
    icon: APP_ICONS.slides,
    description: 'Present and browse slide decks',
    category: 'tool',
    defaultSize: { width: 1200, height: 800 },
    minSize: { width: 640, height: 480 },
    session: {
      restore: true,
      getLaunchProps: getSlidesLaunchProps,
    },
    preview: {
      getTitle: props => getStringProp(props, 'title') ?? 'Slides',
      getSubtitle: () => 'Slide deck',
    },
    isSingleton: false,
    isPinned: false,
  },
  {
    id: 'halftone',
    name: 'Halftone Studio',
    icon: APP_ICONS.halftone,
    description: 'Generate graphic halftone treatments and export images',
    category: 'creative',
    defaultSize: { width: 1040, height: 720 },
    minSize: { width: 320, height: 360 },
    session: restoreEmptySession,
    permissions: ['files.read', 'files.write', 'files.export'],
    isSingleton: true,
    isPinned: true,
  },
  {
    id: 'calculator',
    name: 'Calculator',
    icon: APP_ICONS.calculator,
    description: 'Perform quick calculations',
    category: 'tool',
    defaultSize: { width: 360, height: 520 },
    minSize: { width: 320, height: 440 },
    maxSize: { width: 420, height: 640 },
    session: restoreEmptySession,
    isSingleton: true,
    isPinned: true,
    isMaximizable: false,
    isResizable: false,
  },
  {
    id: 'preview',
    name: 'Preview',
    icon: APP_ICONS.gallery,
    description: 'View images and photos',
    category: 'system',
    defaultSize: { width: 800, height: 600 },
    minSize: { width: 384, height: 256 },
    session: {
      restore: true,
      getLaunchProps: getPreviewLaunchProps,
    },
    preview: {
      getTitle: getPreviewTitle,
      getSubtitle: () => 'Image preview',
      getThumbnail: getPreviewThumbnail,
    },
    isSingleton: false,
    isPinned: true,
  },
  {
    id: 'notes',
    name: 'Notes',
    icon: APP_ICONS.notes,
    description: 'Capture and edit local notes',
    category: 'tool',
    defaultSize: { width: 760, height: 560 },
    minSize: { width: 360, height: 420 },
    session: restoreEmptySession,
    isSingleton: true,
    isPinned: true,
  },
  {
    id: 'settings',
    name: 'Settings',
    icon: APP_ICONS.settings,
    description: 'System and personalization settings',
    category: 'system',
    defaultSize: { width: 700, height: 600 },
    minSize: { width: 384, height: 256 },
    session: restoreEmptySession,
    isSingleton: true,
    isPinned: true,
  },
  {
    id: 'mdx-viewer',
    name: 'Markdown Viewer',
    icon: APP_ICONS.markdown,
    description: 'View markdown files',
    category: 'system',
    defaultSize: { width: 700, height: 800 },
    minSize: { width: 400, height: 300 },
    session: {
      restore: true,
      getLaunchProps: getMarkdownLaunchProps,
    },
    preview: {
      getTitle: getMarkdownTitle,
      getSubtitle: props => {
        const contentType = getStringProp(props, 'contentType')
        return contentType ? `${contentType} markdown` : 'Markdown document'
      },
    },
    isSingleton: false,
    isHelper: true,
    isPinned: false,
  },
  {
    id: 'document',
    name: 'Document Viewer',
    icon: APP_ICONS.document,
    description: 'View PDF documents',
    category: 'system',
    defaultSize: { width: 800, height: 900 },
    minSize: { width: 400, height: 300 },
    session: {
      restore: true,
      getLaunchProps: getDocumentLaunchProps,
    },
    preview: {
      getTitle: getDocumentTitle,
      getSubtitle: () => 'PDF document',
    },
    isSingleton: false,
    isHelper: true,
    isPinned: false,
  },
] as const satisfies AppMetadata[]

export type AppId = (typeof appMetadata)[number]['id']

/**
 * Apps that are off the desktop until they reach the bar (docs/INTENT.md). Their code and what people
 * saved in them stay; delete an id to bring its app back.
 */
const putAwayAppIds: ReadonlySet<AppId> = new Set<AppId>([
  'agent-chat',
  'calculator',
  'halftone',
  'slides',
])

export function isAppPutAway(appId: AppId): boolean {
  return putAwayAppIds.has(appId)
}

export const appIds = appMetadata.map(app => app.id)

export const appNames = Object.fromEntries(appMetadata.map(app => [app.id, app.name])) as Record<
  AppId,
  string
>

const appIdSet = new Set<string>(appIds)

const appMetadataById = new Map<AppId, AppMetadata>(appMetadata.map(app => [app.id, app]))

const legacyAppIdAliases = {} as const satisfies Record<string, AppId>

export function isAppId(appId: string): appId is AppId {
  return appIdSet.has(appId)
}

export function resolveAppId(appId: string): AppId | undefined {
  const aliases: Record<string, AppId | undefined> = legacyAppIdAliases
  const resolvedAppId = aliases[appId] ?? appId
  return isAppId(resolvedAppId) ? resolvedAppId : undefined
}

export function getAppMetadata(appId: string): AppMetadata | undefined {
  const resolvedAppId = resolveAppId(appId)
  return resolvedAppId ? appMetadataById.get(resolvedAppId) : undefined
}
