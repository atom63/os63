import { describe, expect, it } from 'vitest'
import { selectLikelyAppIdsForPrefetch } from './app-components'

describe('selectLikelyAppIdsForPrefetch', () => {
  it('keeps the first three unique app ids', () => {
    expect(
      selectLikelyAppIdsForPrefetch(['settings', 'finder', 'settings', 'notes', 'calculator'])
    ).toEqual(['settings', 'finder', 'notes'])
  })

  it('skips empty app ids', () => {
    expect(selectLikelyAppIdsForPrefetch(['', 'finder', '', 'notes'])).toEqual(['finder', 'notes'])
  })
})
