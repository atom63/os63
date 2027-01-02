import type { AgentTask } from '@atom63/os63'
import type { OsSystemId } from '@atom63/os63/windowing'
import { AGENT_ROUTE, useModelStatus } from './model-status'

interface ToolCall {
  function: { arguments: string; name: string }
  id: string
  type: 'function'
}

interface ModelMessage {
  content: string | null
  /** The model's own notes, which it gets back as they were. */
  reasoning_details?: unknown
  role: 'assistant' | 'tool' | 'user'
  tool_call_id?: string
  tool_calls?: ToolCall[]
}

const MAX_TURNS = 24

interface Ask {
  messages: ModelMessage[]
  system: OsSystemId
  today: string
  tools: unknown[]
}

/** Asks the agent's route for the next step. The route picks the model, gives it its instructions and limits the calls. */
async function ask(request: Ask, signal: AbortSignal) {
  const response = await fetch(AGENT_ROUTE, {
    body: JSON.stringify(request),
    headers: { 'Content-Type': 'application/json' },
    method: 'POST',
    signal,
  })
  if (response.status === 402) {
    useModelStatus.setState({ status: 'used-up' })
    throw new Error('Free requests are used up for today')
  }
  if (response.status === 429) {
    const minutes = Math.ceil(Number(response.headers.get('Retry-After') ?? 60) / 60)
    const wait = minutes === 1 ? 'a minute' : `${minutes} minutes`
    throw new Error(`That was a lot of requests. Try again in ${wait}`)
  }
  if (response.status === 413) throw new Error('That is too much text for one request')
  if (!response.ok) throw new Error('The model did not answer')
  const { message } = (await response.json()) as { message: ModelMessage }
  return message
}

function readArguments(json: string): Record<string, unknown> {
  const value: unknown = JSON.parse(json || '{}')
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new Error('The arguments have to be an object')
  }
  return value as Record<string, unknown>
}

/** What an older look still tells: the text it read. The controls and windows of then are only in the way. */
function shorten(content: string | null): string | null {
  if (!content?.startsWith('{')) return content
  const result = JSON.parse(content) as {
    desktop?: { text?: string }
    result?: string
    text?: string
  }
  const desktop = result.desktop ?? result
  if (!('controls' in desktop)) return content
  return JSON.stringify({ result: result.result, text: desktop.text })
}

/** Lets a model work out the steps: it sees what the tools read, and picks the next one until it is done. */
export const think =
  (request: string): AgentTask =>
  async ({ signal, system, tools, call }) => {
    const definitions = tools.map(({ description, name, parameters }) => ({
      function: { description, name, parameters },
      type: 'function',
    }))
    const today = new Date().toLocaleDateString('en-CA')
    const messages: ModelMessage[] = [{ content: request, role: 'user' }]

    for (let turn = 0; turn < MAX_TURNS; turn += 1) {
      const message = await ask({ messages, system, today, tools: definitions }, signal)
      for (const earlier of messages) {
        if (earlier.role === 'tool') earlier.content = shorten(earlier.content)
      }
      messages.push(message)
      if (!message.tool_calls?.length) return message.content?.trim() || 'Done'
      for (const asked of message.tool_calls) {
        let content: string
        try {
          const result = await call(asked.function.name, readArguments(asked.function.arguments))
          content = typeof result === 'string' ? result : JSON.stringify(result)
        } catch (error) {
          // Being stopped, or out of steps, ends it. Anything else is for the model to work around.
          if (error instanceof DOMException) throw error
          content = `Error: ${error instanceof Error ? error.message : 'It did not work'}`
        }
        messages.push({ content, role: 'tool', tool_call_id: asked.id })
      }
    }
    throw new Error('It went in circles')
  }
