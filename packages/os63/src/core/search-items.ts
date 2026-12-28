import type { ShortcutKeys } from '@atom63/ui-react'
import type { ReactNode } from 'react'

/** Something Spotlight can find. */
export interface SearchItem {
  /** Said in grey after the title: the folder a file is in, or the menu a command is in. */
  detail?: string
  /** The heading it is listed under. */
  group: string
  /** Drawn in a square box, which it fills. */
  icon: ReactNode
  id: string
  /** The shortcut that does the same. */
  keys?: ShortcutKeys
  /** Other words that find it, after everything whose title has them. */
  keywords?: string
  /** Called when it is the chosen row, before it is opened. */
  onIntent?: () => void
  onOpen: () => void
  title: string
}

export interface SearchItemGroup {
  items: SearchItem[]
  label: string
}

/** The same letters, whatever their case or accents. */
export const foldText = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

export const getSearchWords = (query: string) => foldText(query).split(/\s+/).filter(Boolean)

const MAX_GROUP_SIZE = 10
export const TOP_HIT = 'Top Hit'

interface SearchText {
  name: string
  nameParts: string[]
  text: string
}

// Letters are folded once an item, not once a key: a note can be long.
const searchTexts = new WeakMap<SearchItem, SearchText>()

const getParts = (text: string) => text.split(/[^\p{L}\p{N}]+/u)

function getSearchText(item: SearchItem): SearchText {
  const known = searchTexts.get(item)
  if (known) return known
  const name = foldText(item.title)
  const text = { name, nameParts: getParts(name), text: foldText(item.keywords ?? '') }
  searchTexts.set(item, text)
  return text
}

/** One or two Latin letters are in the middle of nearly everything, so they have to start a word. */
const isShort = (word: string) => /^[\p{Script=Latin}\p{N}]{1,2}$/u.test(word)

/** How well an item fits, from 0 for not at all to 5 for the title itself. */
function getScore(item: SearchItem, words: readonly string[]): number {
  const { name, nameParts, text } = getSearchText(item)
  const phrase = words.join(' ')
  if (name === phrase) return 5
  if (name.startsWith(phrase)) return 4
  const starts = (parts: string[], word: string) => parts.some(part => part.startsWith(word))
  if (words.every(word => starts(nameParts, word))) return 3
  if (words.every(word => name.includes(word) && !isShort(word))) return 2
  const textParts = words.some(isShort) ? getParts(text) : []
  return words.every(
    word =>
      starts(nameParts, word) ||
      (isShort(word) ? starts(textParts, word) : name.includes(word) || text.includes(word))
  )
    ? 1
    : 0
}

/**
 * What a query finds: the best fit first, on its own, then the rest under their headings, in the order
 * the headings first appear in `items`.
 */
export function searchItems(items: readonly SearchItem[], query: string): SearchItemGroup[] {
  const words = getSearchWords(query)
  if (words.length === 0) return []
  const found = items
    .map(item => ({ item, score: getScore(item, words) }))
    .filter(({ score }) => score > 0)
    // A stable sort, so equal fits keep the order of `items`.
    .sort((a, b) => b.score - a.score)
    .map(({ item }) => item)
  const [topHit, ...rest] = found
  if (!topHit) return []
  const labels = new Set(items.map(({ group }) => group))
  return [
    { items: [topHit], label: TOP_HIT },
    ...[...labels].map(label => ({
      items: rest.filter(({ group }) => group === label).slice(0, MAX_GROUP_SIZE),
      label,
    })),
  ].filter(group => group.items.length > 0)
}
