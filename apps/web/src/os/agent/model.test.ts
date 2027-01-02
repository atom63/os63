import type { AgentTaskContext } from '@atom63/os63'
import { afterEach, expect, it, vi } from 'vitest'
import { think } from './model'
import { loadModelStatus, useModelStatus } from './model-status'

const answer = (message: object) =>
  new Response(JSON.stringify({ message: { role: 'assistant', ...message } }))
const askFor = (name: string, args: string) => ({
  content: null,
  tool_calls: [{ function: { arguments: args, name }, id: name, type: 'function' }],
})

const createContext = (call: AgentTaskContext['call']): AgentTaskContext => ({
  signal: new AbortController().signal,
  system: 'macos',
  tools: [{ description: 'Opens an app', name: 'open_app', parameters: { type: 'object' } }],
  call,
})

const sent = (fetchMock: ReturnType<typeof vi.fn>, index: number) =>
  JSON.parse((fetchMock.mock.calls[index]?.[1] as RequestInit).body as string) as {
    messages: { content: string; role: string }[]
    tools: unknown[]
  }

afterEach(() => vi.unstubAllGlobals())

it('uses the tools the model asks for, tells it how each went, and ends with its words', async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(answer(askFor('open_app', '{"app":"Nots"}')))
    .mockResolvedValueOnce(answer(askFor('open_app', '{"app":"Notes"}')))
    .mockResolvedValueOnce(answer({ content: 'Notes is open.' }))
  vi.stubGlobal('fetch', fetchMock)
  const call = vi
    .fn()
    .mockRejectedValueOnce(new Error('There is no app called "Nots"'))
    .mockResolvedValueOnce({ front: 'Notes' })

  await expect(think('Open my notes')(createContext(call))).resolves.toBe('Notes is open.')
  expect(call.mock.calls).toEqual([
    ['open_app', { app: 'Nots' }],
    ['open_app', { app: 'Notes' }],
  ])
  expect(sent(fetchMock, 0).tools).toHaveLength(1)
  expect(sent(fetchMock, 1).messages.at(-1)?.content).toBe('Error: There is no app called "Nots"')
  expect(sent(fetchMock, 2).messages.at(-1)?.content).toBe('{"front":"Notes"}')
})

it('sends the controls of the last look only, and the text of them all', async () => {
  const fetchMock = vi.fn()
  for (let turn = 0; turn < 2; turn += 1) {
    fetchMock.mockResolvedValueOnce(answer(askFor('open_app', '{}')))
  }
  fetchMock.mockResolvedValueOnce(answer({ content: 'Done.' }))
  vi.stubGlobal('fetch', fetchMock)
  const desktop = { controls: [{ name: 'Bold' }], text: 'Milk' }
  await think('Open')(createContext(vi.fn().mockResolvedValue({ desktop, result: 'Done' })))
  const results = sent(fetchMock, 2).messages.filter(({ role }) => role === 'tool')
  expect(results.map(({ content }) => JSON.parse(content))).toEqual([
    { result: 'Done', text: 'Milk' },
    { desktop, result: 'Done' },
  ])
})

it('ends when the person stops it, instead of telling the model', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(answer(askFor('open_app', '{}'))))
  const call = vi.fn().mockRejectedValue(new DOMException('The agent was stopped', 'AbortError'))
  await expect(think('Open')(createContext(call))).rejects.toThrow('The agent was stopped')
  expect(fetch).toHaveBeenCalledOnce()
})

it('says how long to wait after many requests, and when the day is used up', async () => {
  const refuse = (status: number, headers = {}) =>
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { headers, status })))
  refuse(429, { 'Retry-After': '601' })
  await expect(think('Open')(createContext(vi.fn()))).rejects.toThrow('Try again in 11 minutes')
  refuse(413)
  await expect(think('Open')(createContext(vi.fn()))).rejects.toThrow('too much text')
  refuse(402)
  await expect(think('Open')(createContext(vi.fn()))).rejects.toThrow('used up for today')
  expect(useModelStatus.getState().status).toBe('used-up')
})

it('takes requests only where the server says so', async () => {
  const load = async (response: Response | Error) => {
    useModelStatus.setState({ status: 'off' })
    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        response instanceof Error ? Promise.reject(response) : Promise.resolve(response)
      )
    )
    await loadModelStatus()
    return useModelStatus.getState().status
  }
  expect(await load(new Response('{"status":"on"}'))).toBe('on')
  expect(await load(new Response('{"status":"used-up"}'))).toBe('used-up')
  expect(await load(new Response('{"error":"The agent is off"}', { status: 404 }))).toBe('off')
  // A static host answers with the page.
  expect(await load(new Response('<!doctype html>'))).toBe('off')
  expect(await load(new Error('Offline'))).toBe('off')
})
