import { create } from 'zustand'

export const AGENT_ROUTE = '/api/agent'

/** Whether a model takes requests in the person's own words: it is off, on, or done for the day. */
type ModelStatus = 'off' | 'on' | 'used-up'

export const useModelStatus = create<{ status: ModelStatus }>()(() => ({ status: 'off' }))

/** Asked before anyone opens the panel, so that the panel has its size from its first frame. */
export async function loadModelStatus(): Promise<void> {
  try {
    const response = await fetch(AGENT_ROUTE)
    if (!response.ok) return
    const { status } = (await response.json()) as { status: ModelStatus }
    useModelStatus.setState({ status })
  } catch {
    // Without the route there are the suggested tasks.
  }
}
