import { useWindowManager } from '@atom63/os63/windowing/components'
import type { SerializableLaunchProps } from '@atom63/os63/windowing/types'
import { resolveAppId, type AppId } from './apps.metadata'

export interface AppRouteLaunchRequest {
  appId: AppId
  props: SerializableLaunchProps
}

type SearchInput = URLSearchParams | string | Record<string, unknown> | undefined
const SAFE_SLUG_PATTERN = /^[a-z0-9][a-z0-9_-]*$/

function normalizePathname(pathname: string): string {
  if (!pathname || pathname === '/') {
    return '/'
  }

  return pathname.replace(/\/+$/, '') || '/'
}

function getSearchParams(search?: SearchInput): URLSearchParams {
  if (search instanceof URLSearchParams) {
    return search
  }

  if (typeof search === 'string') {
    return new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  }

  const params = new URLSearchParams()
  if (!search) {
    return params
  }

  for (const [key, value] of Object.entries(search)) {
    if (typeof value === 'string') {
      params.set(key, value)
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === 'string') {
          params.append(key, item)
        }
      }
    }
  }

  return params
}

function getStringParam(params: URLSearchParams, key: string): string | undefined {
  const value = params.get(key)
  return value && value.trim().length > 0 ? value : undefined
}

function getNumberParam(params: URLSearchParams, key: string): number | undefined {
  const value = params.get(key)
  if (!value) {
    return undefined
  }

  const number = Number(value)
  return Number.isInteger(number) && number >= 0 ? number : undefined
}

function getRouteLaunchProps(
  appId: AppId,
  params: URLSearchParams
): SerializableLaunchProps | null {
  if (appId === 'slides') {
    const slug = getStringParam(params, 'slug') ?? getStringParam(params, 'deck')
    if (!slug) {
      return {}
    }

    const title = getStringParam(params, 'title')
    return {
      slug,
      ...(title ? { title } : {}),
    }
  }

  if (appId === 'preview') {
    const src = getStringParam(params, 'src')
    if (src) {
      const pdfTitle = getStringParam(params, 'title')
      return pdfTitle ? { src, title: pdfTitle } : { src }
    }

    const markdownUrl = getStringParam(params, 'markdownUrl')
    if (markdownUrl) {
      const textTitle = getStringParam(params, 'title')
      return textTitle ? { markdownUrl, title: textTitle } : { markdownUrl }
    }

    const images = [...params.getAll('images'), ...params.getAll('image')].filter(
      image => image.trim().length > 0
    )
    if (images.length === 0) {
      return null
    }

    const title = getStringParam(params, 'title')
    const initialIndex = getNumberParam(params, 'initialIndex')

    return {
      images,
      ...(typeof initialIndex === 'number' ? { initialIndex } : {}),
      ...(title ? { title } : {}),
    }
  }

  return {}
}

function formatSlugTitle(slug: string): string {
  return slug
    .split(/[-_]/)
    .filter(Boolean)
    .map(part => `${part.charAt(0).toUpperCase()}${part.slice(1)}`)
    .join(' ')
}

/** `/docs/<slug>` opens a Markdown file from the Documents folder. */
function resolveDocsRouteLaunch(
  slug: string,
  params: URLSearchParams
): AppRouteLaunchRequest | null {
  if (!SAFE_SLUG_PATTERN.test(slug)) {
    return null
  }

  return {
    appId: 'preview',
    props: {
      markdownUrl: `/finder/documents/${slug}.md`,
      title: getStringParam(params, 'title') ?? formatSlugTitle(slug),
    },
  }
}

export function resolveAppRouteLaunch(
  pathname: string,
  search?: SearchInput
): AppRouteLaunchRequest | null {
  const normalizedPathname = normalizePathname(pathname)
  const params = getSearchParams(search)

  const aliasPathMatch = normalizedPathname.match(/^\/([^/]+)\/([^/]+)$/)
  if (aliasPathMatch) {
    const [, alias, slug] = aliasPathMatch
    return alias === 'docs' ? resolveDocsRouteLaunch(slug, params) : null
  }

  const directAppPathMatch = normalizedPathname.match(/^\/([^/]+)$/)
  if (!directAppPathMatch) {
    return null
  }

  const appId = resolveAppId(directAppPathMatch[1])
  if (!appId) {
    return null
  }

  const props = getRouteLaunchProps(appId, params)
  return props ? { appId, props } : null
}

/**
 * Opens what a link asks for. A window that already shows it comes to the front; one of the same app
 * with another file in it stays as it is.
 */
export function openRouteLaunch({ appId, props }: AppRouteLaunchRequest): void {
  const { focusWindow, launchApp, windows } = useWindowManager.getState()
  const shown = [...windows.values()].find(window => {
    const current = (window.metadata.appProps ?? {}) as Record<string, unknown>
    return (
      window.appId === appId &&
      Object.entries(props).every(
        ([key, value]) => JSON.stringify(current[key]) === JSON.stringify(value)
      )
    )
  })
  if (shown) focusWindow(shown.id)
  else launchApp(appId, props)
}
