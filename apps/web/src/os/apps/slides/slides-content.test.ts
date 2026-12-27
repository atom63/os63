import { describe, expect, it } from 'vitest'
import {
  getAllSlideDecks,
  getSlideDeckBySlug,
  loadDeckContent,
  loadDeckSource,
} from './slides-content'

/*
 * The two `load*` calls below are dynamic imports, so this test's clock covers
 * transforming the deck and its module graph, not just the assertions. That
 * cost tracks how much CPU the worker gets: the same test measures 532ms run
 * alone, 2.3s alongside the rest of this suite, and passed the 5s default only
 * until a two-core runner executing the whole repo's verify pushed it over —
 * which is why it failed in the publish gate and never in a filtered PR run.
 * Sized to the work, not to a slow assertion.
 */
const DECK_LOAD_TIMEOUT_MS = 20_000

describe('slides-content local decks', () => {
  it(
    'lists and loads only OS63-owned decks',
    async () => {
      expect(getAllSlideDecks().some(deck => deck.slug === 'removed-deck')).toBe(false)

      const content = await loadDeckContent('slides-template')
      expect(content).toBeTypeOf('function')

      const deck = getSlideDeckBySlug('slides-template')
      expect(deck?.content).toBe(content)
      expect(deck?.meta.title).toBe('Slide Templates')

      const source = await loadDeckSource('slides-template')
      expect(source).toContain('<CoverSlide')
      expect(source).toContain('<Collage')
      expect(source).toContain('title: "Slide Templates"')
    },
    DECK_LOAD_TIMEOUT_MS
  )
})
