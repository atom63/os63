import { create } from 'zustand'

export type AgentStatus = 'asking' | 'done' | 'failed' | 'idle' | 'paused' | 'stopped' | 'working'

export interface AgentStep {
  id: number
  label: string
  status: 'complete' | 'error' | 'running'
}

interface DesktopAgentState {
  /** Whether what the agent changed can still be put back. */
  canPutBack: boolean
  isPanelOpen: boolean
  /** What needs the person's yes. */
  question: string | null
  request: string
  /** What the agent said at the end, or why it stopped. */
  result: string
  startedAt: number | null
  status: AgentStatus
  steps: readonly AgentStep[]
}

export const IDLE_AGENT: DesktopAgentState = {
  canPutBack: false,
  isPanelOpen: false,
  question: null,
  request: '',
  result: '',
  startedAt: null,
  status: 'idle',
  steps: [],
}

/** What the desktop shows of the agent. Only `run.ts` changes it, apart from the panel being open. */
export const useDesktopAgent = create<DesktopAgentState>()(() => IDLE_AGENT)

export const setAgentPanelOpen = (isPanelOpen: boolean) => useDesktopAgent.setState({ isPanelOpen })

/** Whether a task has begun and not ended. */
export const selectIsAgentBusy = ({ status }: Pick<DesktopAgentState, 'status'>) =>
  status === 'working' || status === 'paused' || status === 'asking'

export function selectAgentStepLabel({ steps }: Pick<DesktopAgentState, 'steps'>): string {
  const last = steps.at(-1)
  return last?.status === 'running' ? last.label : ''
}
