import type { SlideDeckItem } from '@atom63/slides'
import { describe, expect, it } from 'vitest'
import { filterDecks, sortDecks } from './slides-picker-utils'

const deck = (slug: string, title: string, date: string, description?: string): SlideDeckItem => ({
  slug,
  meta: { title, date, description },
})

const decks: SlideDeckItem[] = [
  deck('a', 'React Patterns', '2026-04-16', 'Hooks and composition'),
  deck('b', 'Design Systems', '2026-04-02', 'Tokens and theming'),
  deck('c', 'Accessibility', '2026-04-16'),
]

describe('filterDecks', () => {
  it('returns all decks for an empty or whitespace query', () => {
    expect(filterDecks(decks, '')).toHaveLength(3)
    expect(filterDecks(decks, '   ')).toHaveLength(3)
  })

  it('matches on title, case-insensitively', () => {
    expect(filterDecks(decks, 'react').map(d => d.slug)).toEqual(['a'])
  })

  it('matches on description', () => {
    expect(filterDecks(decks, 'tokens').map(d => d.slug)).toEqual(['b'])
  })

  it('returns empty when nothing matches', () => {
    expect(filterDecks(decks, 'zzz')).toEqual([])
  })
})

describe('sortDecks', () => {
  it('sorts by name ascending', () => {
    expect(sortDecks(decks, { key: 'name', dir: 'asc' }).map(d => d.slug)).toEqual(['c', 'b', 'a'])
  })

  it('sorts by name descending', () => {
    expect(sortDecks(decks, { key: 'name', dir: 'desc' }).map(d => d.slug)).toEqual(['a', 'b', 'c'])
  })

  it('sorts by date ascending (stable for equal dates: a before c)', () => {
    expect(sortDecks(decks, { key: 'date', dir: 'asc' }).map(d => d.slug)).toEqual(['b', 'a', 'c'])
  })

  it('sorts by date descending (stable for equal dates: a before c)', () => {
    expect(sortDecks(decks, { key: 'date', dir: 'desc' }).map(d => d.slug)).toEqual(['a', 'c', 'b'])
  })

  it('does not mutate the input', () => {
    const before = [...decks]
    sortDecks(decks, { key: 'name', dir: 'asc' })
    expect(decks).toEqual(before)
  })
})
