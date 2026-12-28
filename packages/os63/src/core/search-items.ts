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

const MAX_GROUP_SIZE = 5
export const TOP_HIT = 'Top Hit'

/** Whether a word of the text starts with this one. Chinese and the like are written without spaces. */
const hasWord = (text: string, word: string) =>
  /^[^\p{Script=Latin}\p{N}]/u.test(word)
    ? text.includes(word)
    : text.split(/[^\p{L}\p{N}]+/u).some(part => part.startsWith(word))

/** How well a title fits, from 0 for not at all to 5 for the title itself. */
function getScore({ keywords = '', title }: SearchItem, words: readonly string[]): number {
  const name = foldText(title)
  const phrase = words.join(' ')
  if (name === phrase) return 5
  if (name.startsWith(phrase)) return 4
  if (words.every(word => hasWord(name, word))) return 3
  const text = `${name} ${foldText(keywords)}`
  // One letter is in the middle of nearly everything.
  if (phrase.length > 1 && words.every(word => name.includes(word))) return 2
  return words.every(word => hasWord(text, word)) ? 1 : 0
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
