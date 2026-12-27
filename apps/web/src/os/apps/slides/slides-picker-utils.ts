import type { SlideDeckItem } from '@atom63/slides'

export interface DeckSort {
  key: 'name' | 'date'
  dir: 'asc' | 'desc'
}

/** Case-insensitive substring match on title + description. Empty query → all. */
export function filterDecks(decks: SlideDeckItem[], query: string): SlideDeckItem[] {
  const q = query.trim().toLowerCase()
  if (!q) return decks
  return decks.filter(deck => {
    const title = deck.meta.title.toLowerCase()
    const description = (deck.meta.description ?? '').toLowerCase()
    return title.includes(q) || description.includes(q)
  })
}

/**
 * Stable, non-mutating sort. Negating the comparator (rather than reversing)
 * keeps equal-key rows in source order for both directions.
 */
export function sortDecks(decks: SlideDeckItem[], sort: DeckSort): SlideDeckItem[] {
  const factor = sort.dir === 'desc' ? -1 : 1
  return [...decks].sort((a, b) => {
    const cmp =
      sort.key === 'name'
        ? a.meta.title.localeCompare(b.meta.title)
        : (a.meta.date ?? '').localeCompare(b.meta.date ?? '')
    return cmp * factor
  })
}
