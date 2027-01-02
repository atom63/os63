import type { IconName } from '@atom63/icons/icons'
import type { OsSystemId } from '@atom63/os63/windowing'
import type { AppDefinition, SerializableLaunchProps } from '@atom63/os63/windowing/types'

export type AppMetadata = Omit<AppDefinition, 'component'>

const APP_ICONS = {
  'about-system': 'appInfo',
  'agent-chat': 'appAgentChat',
  calculator: 'appCalculator',
  document: 'appDocument',
  finder: 'appFinder',
  halftone: 'appGallery',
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

function getPreviewTitle(props: Record<string, unknown>): string | undefined {
  const title = getStringProp(props, 'title')
  if (title) {
    return title
  }

  const src = getStringProp(props, 'src') ?? getStringProp(props, 'markdownUrl')
  if (src) {
    return getPathBasename(src)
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
  const src = getStringProp(props, 'src')
  if (src) {
    const title = getStringProp(props, 'title')
    return title ? { src, title } : { src }
  }

  const markdownUrl = getStringProp(props, 'markdownUrl')
  if (markdownUrl) {
    const title = getStringProp(props, 'title')
    return title ? { markdownUrl, title } : { markdownUrl }
  }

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
    getDocumentId: props => getStringProp(props, 'path') ?? '/',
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
    defaultSize: { width: 300, height: 440 },
    minSize: { width: 300, height: 440 },
    maxSize: { width: 300, height: 440 },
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
    getDocumentId: props => getStringProp(props, 'slug'),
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
    description: 'View pictures, PDFs and text',
    isPlaceRemembered: false,
    // The page and the zoom are still there after a trip to the Dock.
    mountPolicy: 'preserve-minimized',
    category: 'system',
    defaultSize: { width: 800, height: 600 },
    minSize: { width: 384, height: 256 },
    session: {
      restore: true,
      getLaunchProps: getPreviewLaunchProps,
    },
    preview: {
      getTitle: getPreviewTitle,
      getSubtitle: props => {
        if (getStringProp(props, 'src')) return 'PDF document'
        return getStringProp(props, 'markdownUrl') ? 'Markdown document' : 'Picture'
      },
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
    defaultSize: { width: 900, height: 600 },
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

/** The apps that a system knows by another name. */
const windowsAppNames: Partial<Record<AppId, string>> = { finder: 'File Explorer' }

export const getAppName = ({ id, name }: { id: AppId; name: string }, system: OsSystemId): string =>
  (system === 'windows' && windowsAppNames[id]) || name

export const appIds = appMetadata.map(app => app.id)

export const appNames = Object.fromEntries(appMetadata.map(app => [app.id, app.name])) as Record<
  AppId,
  string
>

const appIdSet = new Set<string>(appIds)

const appMetadataById = new Map<AppId, AppMetadata>(appMetadata.map(app => [app.id, app]))

/** Apps another one took over, for the links people kept. */
const legacyAppIdAliases = {
  document: 'preview',
  'mdx-viewer': 'preview',
} as const satisfies Record<string, AppId>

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
