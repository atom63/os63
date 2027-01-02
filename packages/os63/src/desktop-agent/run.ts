import type { OsSystemId } from '../windowing'
import { createDesktopTools } from './desktop-tools'
import { AgentGate } from './gate'
import { createHands } from './hands'
import { AgentLedger } from './ledger'
import { DESKTOP_LEDGER } from './ledger-sources'
import { type AgentStatus, type AgentStep, IDLE_AGENT, useDesktopAgent } from './store'
import type { AgentTask, AgentToolArgs, DesktopAgentConfig } from './types'

/** Enough for any task worth watching, and an end to one that goes in circles. */
export const MAX_AGENT_STEPS = 24

interface Run {
  answer: ((isAllowed: boolean) => void) | null
  gate: AgentGate
  ledger: AgentLedger
}

interface StartOptions {
  config: DesktopAgentConfig
  request: string
  system: OsSystemId
  task: AgentTask
}

let current: Run | null = null

const update = (change: Partial<ReturnType<typeof useDesktopAgent.getState>>) =>
  useDesktopAgent.setState(change)

const nextFrames = () =>
  new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))

const changeStep = (id: number, status: AgentStep['status']) =>
  update({
    steps: useDesktopAgent
      .getState()
      .steps.map(step => (step.id === id ? { ...step, status } : step)),
  })

/** A press or a key of the person's own, outside what the agent shows, gives them the desktop. */
function onPersonActs(event: Event): void {
  if (!event.isTrusted || !current) return
  const { status } = useDesktopAgent.getState()
  if (event instanceof KeyboardEvent && event.key === 'Escape') {
    if (status === 'working' || status === 'paused') {
      event.preventDefault()
      // The panel opens with what was done, and the same key would close it again.
      event.stopPropagation()
      stopAgent()
    }
    return
  }
  if (event instanceof KeyboardEvent && /^(Alt|Control|Meta|Shift)$/.test(event.key)) return
  if (event.target instanceof Element && event.target.closest('[data-agent-hidden]')) return
  pauseAgent()
}

const PERSON_EVENTS = ['pointerdown', 'keydown'] as const

function watchPerson(isWatching: boolean): void {
  for (const type of PERSON_EVENTS) {
    if (isWatching) globalThis.addEventListener(type, onPersonActs, true)
    else globalThis.removeEventListener(type, onPersonActs, true)
  }
}

/** Starts a task. One that is still going ends first. */
export async function startAgent({ config, request, system, task }: StartOptions): Promise<void> {
  stopAgent()
  const gate = new AgentGate()
  const ledger = new AgentLedger([...(config.ledger ?? []), ...DESKTOP_LEDGER])
  const run: Run = { answer: null, gate, ledger }
  current = run
  update({ ...IDLE_AGENT, request, startedAt: Date.now(), status: 'working' })
  watchPerson(true)

  const approve = (question: string) =>
    new Promise<boolean>(resolve => {
      run.answer = isAllowed => {
        run.answer = null
        // What the person did while they were asked stays theirs.
        ledger.skip()
        update({ isPanelOpen: false, question: null, status: 'working' })
        resolve(isAllowed)
      }
      ledger.record()
      update({ isPanelOpen: true, question, status: 'asking' })
    })

  const hands = createHands(gate)
  const tools = [...createDesktopTools({ approve, gate, hands }), ...(config.tools?.(hands) ?? [])]
  let stepId = 0

  const call = async (name: string, args: AgentToolArgs = {}, label?: string) => {
    await gate.pass()
    const tool = tools.find(entry => entry.name === name)
    if (!tool) throw new Error(`There is no tool called "${name}"`)
    const stepLabel = label ?? tool.describe?.(args)
    if (!stepLabel) return tool.run(args)
    if (stepId >= MAX_AGENT_STEPS) {
      throw new DOMException(`It took more than ${MAX_AGENT_STEPS} steps`, 'QuotaExceededError')
    }
    const id = ++stepId
    update({
      steps: [...useDesktopAgent.getState().steps, { id, label: stepLabel, status: 'running' }],
    })
    try {
      const result = await tool.run(args)
      await gate.pass()
      changeStep(id, 'complete')
      return result
    } catch (error) {
      changeStep(id, 'error')
      throw error
    } finally {
      // While the person has the desktop, and once they stopped it, what changes is theirs.
      if (current === run && !gate.isHeld && !gate.signal.aborted) ledger.record()
    }
  }

  const finish = (status: AgentStatus, result: string) => {
    if (current !== run) return
    watchPerson(false)
    update({ canPutBack: ledger.hasChanges, isPanelOpen: true, question: null, result, status })
  }

  try {
    // A moment for Spotlight to go, and for the pointer to be seen.
    await gate.wait(450)
    const result = await task({ signal: gate.signal, system, tools, call })
    await gate.pass()
    finish('done', result)
  } catch (error) {
    // Stopping already said so.
    if (gate.signal.aborted) return
    finish('failed', error instanceof Error ? error.message : 'Something went wrong')
  }
}

/** Gives the person the desktop until they say to carry on. */
export function pauseAgent(): void {
  if (!current || useDesktopAgent.getState().status !== 'working') return
  // What is done so far is the agent's, and what comes next is the person's.
  // The gate goes first, as it lets go of what the agent holds.
  current.gate.hold()
  current.ledger.record()
  update({ isPanelOpen: true, status: 'paused' })
}

export function resumeAgent(): void {
  if (!current || useDesktopAgent.getState().status !== 'paused') return
  current.ledger.skip()
  update({ isPanelOpen: false, status: 'working' })
  current.gate.release()
}

export function stopAgent(): void {
  const { status } = useDesktopAgent.getState()
  if (!current || !['asking', 'paused', 'working'].includes(status)) return
  current.gate.stop()
  if (status === 'working') current.ledger.record()
  else current.ledger.skip()
  watchPerson(false)
  update({
    canPutBack: current.ledger.hasChanges,
    isPanelOpen: true,
    question: null,
    result: '',
    status: 'stopped',
    steps: useDesktopAgent
      .getState()
      .steps.map(step => (step.status === 'running' ? { ...step, status: 'error' } : step)),
  })
  current.answer?.(false)
}

export const answerAgent = (isAllowed: boolean) => current?.answer?.(isAllowed)

/** Undoes what the agent changed. What the person changed since stays. */
export async function putAgentBack(): Promise<void> {
  const ledger = current?.ledger
  current = null
  update(IDLE_AGENT)
  await ledger?.putBack(nextFrames)
}

/** Keeps what the agent did, and forgets how it was before. */
export function dismissAgent(): void {
  stopAgent()
  current = null
  update(IDLE_AGENT)
}
