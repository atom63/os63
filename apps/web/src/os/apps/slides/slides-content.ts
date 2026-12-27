import type { SlideDeckItem, SlideDeckMeta } from '@atom63/slides'
import type { ComponentType } from 'react'
import { manifest } from '../../../content/slides/manifest.gen'

const mdxSlideModules = import.meta.glob<{ default: ComponentType }>(
  '../../../content/slides/**/*.mdx'
)
const mdxSlideSources = import.meta.glob<{ default: string }>('../../../content/slides/**/*.mdx', {
  query: '?raw',
})

const _contentCache = new Map<string, ComponentType>()

const _sourceCache = new Map<string, string>()

/** Drop cached compiled content / raw source for a slug (or all decks). */
function invalidateDeckCaches(slug?: string) {
  if (slug) {
    _contentCache.delete(slug)
    _sourceCache.delete(slug)
    return
  }
  _contentCache.clear()
  _sourceCache.clear()
}

const _localDeckList: SlideDeckItem[] = (Object.entries(manifest) as [string, SlideDeckMeta][]).map(
  ([slug, meta]) => ({ slug, meta })
)

const _deckList: SlideDeckItem[] = _localDeckList
  // Sort newest-first by comparing the ISO `YYYY-MM-DD` strings directly.
  // Lexicographic order matches chronological order and avoids the timezone
  // shift `new Date('2026-04-16')` (UTC midnight) introduces.
  .sort((a, b) => (b.meta.date ?? '').localeCompare(a.meta.date ?? ''))

const _deckMetaMap = new Map<string, SlideDeckMeta>(_deckList.map(d => [d.slug, d.meta]))

export function getAllSlideDecks(): SlideDeckItem[] {
  return _deckList
}

export function getSlideDeckBySlug(slug: string): SlideDeckItem | null {
  const meta = _deckMetaMap.get(slug)
  if (!meta) return null
  const content = _contentCache.get(slug)
  return { slug, meta, content }
}

export async function loadDeckContent(slug: string): Promise<ComponentType | null> {
  const bypassCache = import.meta.env.DEV
  if (bypassCache) {
    invalidateDeckCaches(slug)
  } else {
    const cached = _contentCache.get(slug)
    if (cached) return cached
  }

  const modulePath = Object.keys(mdxSlideModules).find(p => p.endsWith(`/${slug}.mdx`))
  if (!modulePath) return null

  const mod = await mdxSlideModules[modulePath]()
  _contentCache.set(slug, mod.default)
  return mod.default
}

/** Load a deck's raw MDX text (for the read-only source view). */
export async function loadDeckSource(slug: string): Promise<string | null> {
  const cached = _sourceCache.get(slug)
  if (cached !== undefined) return cached

  const modulePath = Object.keys(mdxSlideSources).find(p => p.endsWith(`/${slug}.mdx`))
  if (!modulePath) return null

  const mod = await mdxSlideSources[modulePath]()
  _sourceCache.set(slug, mod.default)
  return mod.default
}
