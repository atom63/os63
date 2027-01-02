import { placeAgentPointer } from './pointer'
import type { startAgent } from './run'

export { AgentPointer } from './agent-pointer'
export { AgentStatusItem } from './agent-status-item'
export type * from './types'

/** Starts a task from elsewhere in the shell. What runs it is only loaded then. */
export async function startDesktopAgent(options: Parameters<typeof startAgent>[0]): Promise<void> {
  const button = document.querySelector('[data-agent-status]')?.getBoundingClientRect()
  if (button) placeAgentPointer({ x: button.left + button.width / 2, y: button.bottom })
  const run = await import('./run')
  await run.startAgent(options)
}
