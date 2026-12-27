import { describe, expect, it } from 'vitest'
import {
  SOURCE_SIDEBAR_DEFAULT_WIDTH,
  isOverlayWidth,
  sourceWidthKey,
} from './source-sidebar-utils'

describe('source-sidebar-utils', () => {
  it('namespaces the width store key per window', () => {
    expect(sourceWidthKey('win-7')).toBe('win-7:source')
  })

  it('has a sensible default width', () => {
    expect(SOURCE_SIDEBAR_DEFAULT_WIDTH).toBe(400)
  })

  it('overlays only below the 768px breakpoint', () => {
    expect(isOverlayWidth(767)).toBe(true)
    expect(isOverlayWidth(768)).toBe(false)
    expect(isOverlayWidth(1200)).toBe(false)
  })
})
