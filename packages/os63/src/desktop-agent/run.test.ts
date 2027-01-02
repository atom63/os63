import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { getNoteText } from '../stores/note-doc'
import { useNotesStore } from '../stores/notes-store'
import {
  dismissAgent,
  MAX_AGENT_STEPS,
  pauseAgent,
  putAgentBack,
  resumeAgent,
  startAgent,
  stopAgent,
} from './run'
import { useDesktopAgent } from './store'
import type { AgentTask, AgentTool, DesktopAgentConfig } from './types'

const note = (run: AgentTool['run']): DesktopAgentConfig => ({
  suggestions: [],
  tools: () => [{ describe: () => 'Writing', description: '', name: 'note', parameters: {}, run }],
})
const createNote = () => Promise.resolve(useNotesStore.getState().create())
const start = (task: AgentTask, config = note(createNote)) =>
  startAgent({ config, request: 'Try it', system: 'macos', task })
const state = () => useDesktopAgent.getState()

beforeEach(() => {
  localStorage.clear()
  useNotesStore.setState({ notes: [] })
})
afterEach(() => dismissAgent())

it('lists its steps, says what it did, and puts it back', async () => {
  await start(async ({ call }) => {
    await call('note')
    return 'There is a note'
  })
  expect(state()).toMatchObject({
    canPutBack: true,
    isPanelOpen: true,
    result: 'There is a note',
    status: 'done',
    steps: [{ label: 'Writing', status: 'complete' }],
  })
  await putAgentBack()
  expect(useNotesStore.getState().notes).toEqual([])
  expect(state().status).toBe('idle')
})

it('does nothing while the person has the desktop, and keeps what they did', async () => {
  const run = vi.fn(createNote)
  const ended = start(async ({ call }) => {
    await call('note')
    return 'Done'
  }, note(run))
  pauseAgent()
  useNotesStore.getState().writeSticky('mine')
  await new Promise(resolve => setTimeout(resolve, 600))
  expect(run).not.toHaveBeenCalled()
  expect(state()).toMatchObject({ isPanelOpen: true, status: 'paused' })

  resumeAgent()
  await ended
  expect(run).toHaveBeenCalledOnce()
  await putAgentBack()
  expect(useNotesStore.getState().notes.map(({ doc }) => getNoteText(doc))).toEqual(['mine'])
})

it('uses no tool after it was stopped', async () => {
  const run = vi.fn(createNote)
  const ended = start(
    async ({ call }) => {
      await call('note')
      await call('note')
      return 'Done'
    },
    note(async () => {
      await run()
      stopAgent()
    })
  )
  await ended
  expect(run).toHaveBeenCalledOnce()
  expect(state()).toMatchObject({ canPutBack: true, status: 'stopped' })
})

it('says why it could not finish, and ends one that goes in circles', async () => {
  await start(async ({ call }) => String(await call('nothing')))
  expect(state()).toMatchObject({ result: 'There is no tool called "nothing"', status: 'failed' })

  await start(
    async ({ call }) => {
      for (;;) await call('note')
    },
    note(async () => {})
  )
  expect(state().status).toBe('failed')
  expect(state().steps).toHaveLength(MAX_AGENT_STEPS)
})
