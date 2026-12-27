import { llm } from '@atom63/agent-chat'
import { createAgentRuntime, type AgentRuntime } from '@atom63/agent'
import { getSystemPrompt } from './get-system-prompt'

/**
 * One host-owned runtime for the whole OS63 Agent app. The Agent app
 * represents a single logical conversation across window close/reopen, so
 * this is a module-level singleton rather than a per-mount owned runtime
 * (unlike the Design System's per-panel factory) — closing and reopening
 * the window must not lose the transcript.
 */
export const os63AgentRuntime: AgentRuntime = createAgentRuntime({
  getSystemPrompt,
  startDelayMs: 500,
  threadId: 'os63-agent',
  transport: llm,
})
