import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useModelStatus } from './model-status'
import { useAgentConfig } from './use-agent-config'

vi.mock('@/contexts/theme-context', () => {
  const mode = { setTheme: () => {}, theme: 'light' }
  return { useTheme: () => mode }
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  useModelStatus.setState({ status: 'off' })
})

it('takes own words only while requests are left, and the suggested tasks always', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve(new Response('{"status":"on"}')))
  )
  const { result } = renderHook(() => useAgentConfig('macos'))
  expect(result.current).toMatchObject({ think: undefined, thinkNote: undefined })
  expect(result.current.suggestions).toHaveLength(4)

  await vi.waitFor(() => expect(result.current.think).toBeDefined())
  expect(result.current.thinkNote).toContain('Claude reads')

  act(() => useModelStatus.setState({ status: 'used-up' }))
  expect(result.current.think).toBeUndefined()
  expect(result.current.thinkNote).toContain('used up for today')
  expect(result.current.suggestions).toHaveLength(4)

  // Back in the tab on the next day.
  document.dispatchEvent(new Event('visibilitychange'))
  await vi.waitFor(() => expect(result.current.think).toBeDefined())
})
