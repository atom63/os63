import { describe, expect, it } from 'vitest'
import { catalogDropId, moveBefore, parseCatalogDropId } from './catalog-order'

describe('moveBefore', () => {
  it('moves an item forward (before a later target)', () => {
    expect(moveBefore(['a', 'b', 'c', 'd'], 'a', 'c')).toEqual(['b', 'a', 'c', 'd'])
  })
  it('moves an item backward (before an earlier target)', () => {
    expect(moveBefore(['a', 'b', 'c', 'd'], 'd', 'b')).toEqual(['a', 'd', 'b', 'c'])
  })
  it('is a no-op when moving onto itself', () => {
    expect(moveBefore(['a', 'b', 'c'], 'b', 'b')).toEqual(['a', 'b', 'c'])
  })
  it('is a no-op when the target is absent', () => {
    expect(moveBefore(['a', 'b', 'c'], 'a', 'z')).toEqual(['a', 'b', 'c'])
  })
})

describe('catalog drop id', () => {
  it('round-trips', () => {
    expect(parseCatalogDropId(catalogDropId('weather'))).toBe('weather')
  })
  it('returns null for non-catalog ids', () => {
    expect(parseCatalogDropId('something-else')).toBeNull()
  })
})
