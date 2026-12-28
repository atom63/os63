import { OS_Z_LAYERS } from '@atom63/styles/os/z-layers'
import { describe, expect, it } from 'vitest'
import { OVERVIEW_Z_INDEX } from './overview-stack'

describe('overview stack', () => {
  it('keeps the launcher in reach over the backdrop, and the windows over both', () => {
    expect(OVERVIEW_Z_INDEX.backdrop).toBeLessThan(OS_Z_LAYERS.dock)
    expect(OVERVIEW_Z_INDEX.windowBase).toBeGreaterThan(OS_Z_LAYERS.dock)
    expect(OVERVIEW_Z_INDEX.label).toBeGreaterThan(OVERVIEW_Z_INDEX.windowBase)
  })
})
