import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useWindowOverviewLayout } from './use-window-overview-layout'

beforeEach(() => {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      addEventListener: vi.fn(),
      matches: query.includes('max-width'),
      media: query,
      removeEventListener: vi.fn(),
    })),
  })
})

describe('useWindowOverviewLayout', () => {
  it('returns null when overview is disabled', () => {
    const { result } = renderHook(() => useWindowOverviewLayout(3, false))
    expect(result.current).toBeNull()
  })

  it('returns null when there are no overview windows', () => {
    const { result } = renderHook(() => useWindowOverviewLayout(0, true))
    expect(result.current).toBeNull()
  })

  it('returns a shared grid when overview is enabled', () => {
    const { result } = renderHook(() => useWindowOverviewLayout(2, true))
    expect(result.current).not.toBeNull()
    expect(result.current?.grid.cols).toBe(2)
    expect(result.current?.viewportSize.width).toBeGreaterThan(0)
  })
})
