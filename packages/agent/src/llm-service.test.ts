import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AgentRunRequest, AgentTransportEvent } from '@atom63/agent'
import { LLMService } from './llm-service'

const encoder = new TextEncoder()

function makeStream(chunks: string[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk))
      }
      controller.close()
    },
  })
}

function sseToken(content: string) {
  return `data: ${JSON.stringify({
    choices: [{ delta: { content } }],
  })}\n\n`
}

function stubFetchWithChunks(chunks: string[]) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(makeStream(chunks), { status: 200 }))
  )
}

async function collect(
  iterable: AsyncIterable<AgentTransportEvent>
): Promise<AgentTransportEvent[]> {
  const events: AgentTransportEvent[] = []
  for await (const event of iterable) {
    events.push(event)
  }
  return events
}

const request: AgentRunRequest = {
  messages: [{ content: 'Hi', parts: [{ text: 'Hi', type: 'text' }], role: 'user' }],
  runId: 'run-1',
  threadId: 'thread-1',
}

const context = { signal: new AbortController().signal }

describe('LLMService streaming', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('buffers partial SSE lines so split network chunks do not drop text', async () => {
    const firstLine = sseToken('OS63 is a desktop that runs in the browser.')
    const secondLine = sseToken('\n\n[WIDGET:weather]')
    const responseBody = firstLine + secondLine + 'data: [DONE]\n\n'

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        return new Response(
          makeStream([
            responseBody.slice(0, 24),
            responseBody.slice(24, 57),
            responseBody.slice(57, 79),
            responseBody.slice(79),
          ]),
          { status: 200 }
        )
      })
    )

    const result = await new LLMService().getCompletion([
      { role: 'user', content: 'What is OS63?' },
    ])

    expect(result).toBe('OS63 is a desktop that runs in the browser.\n\n[WIDGET:weather]')
  })

  it('emits typed events with the request run id', async () => {
    stubFetchWithChunks([sseToken('Hello'), 'data: [DONE]\n\n'])
    const service = new LLMService()
    const events = []

    for await (const event of service.stream(
      {
        messages: [{ content: 'Hi', parts: [{ text: 'Hi', type: 'text' }], role: 'user' }],
        runId: 'run-7',
        threadId: 'thread-2',
      },
      { signal: new AbortController().signal }
    )) {
      events.push(event)
    }

    expect(events).toEqual([
      { runId: 'run-7', type: 'response-start' },
      { delta: 'Hello', runId: 'run-7', type: 'text-delta' },
      { runId: 'run-7', type: 'finish' },
    ])
  })

  it('fails with invalid-response instead of skipping malformed data', async () => {
    stubFetchWithChunks(['data: {bad json}\n\n'])
    const service = new LLMService()

    await expect(collect(service.stream(request, context))).rejects.toMatchObject({
      publicError: {
        code: 'invalid-response',
        retryable: true,
      },
    })
  })

  it('reads SSE data lines that omit the optional space', async () => {
    // The spec strips one optional space after the field name, so a compliant
    // server may write `data:{...}`. Requiring the space dropped every event
    // and completed the run with an empty answer.
    stubFetchWithChunks([
      `data:${JSON.stringify({ choices: [{ delta: { content: 'Hello' } }] })}\n\n`,
      'data:[DONE]\n\n',
    ])

    await expect(collect(new LLMService().stream(request, context))).resolves.toEqual([
      { runId: 'run-1', type: 'response-start' },
      { delta: 'Hello', runId: 'run-1', type: 'text-delta' },
      { runId: 'run-1', type: 'finish' },
    ])
  })

  it('fails the run when the provider reports an error mid-stream', async () => {
    stubFetchWithChunks([
      sseToken('Partial '),
      `data: ${JSON.stringify({ error: { message: 'context_length_exceeded' } })}\n\n`,
    ])

    await expect(collect(new LLMService().stream(request, context))).rejects.toMatchObject({
      publicError: { code: 'invalid-response', retryable: true },
    })
  })

  it('fails the run on a Responses API failure event', async () => {
    stubFetchWithChunks([`data: ${JSON.stringify({ type: 'response.failed' })}\n\n`])

    await expect(collect(new LLMService().stream(request, context))).rejects.toMatchObject({
      publicError: { code: 'invalid-response', retryable: true },
    })
  })

  it('keeps the provider message out of the public error', async () => {
    stubFetchWithChunks([
      `data: ${JSON.stringify({ error: { message: 'org-secret-quota-detail' } })}\n\n`,
    ])

    await expect(collect(new LLMService().stream(request, context))).rejects.toMatchObject({
      publicError: { message: 'Something went wrong. Please try again.' },
    })
  })

  it('sends max_completion_tokens and omits temperature unless set', async () => {
    // Reasoning models reject `max_tokens` outright and reject any temperature
    // but their default, so the request must not carry either by default.
    stubFetchWithChunks(['data: [DONE]\n\n'])
    await collect(new LLMService().stream(request, context))

    const [, init] = (globalThis.fetch as unknown as { mock: { calls: [string, RequestInit][] } })
      .mock.calls[0]!
    const body = JSON.parse(init.body as string) as Record<string, unknown>

    expect(body.max_completion_tokens).toBe(4096)
    expect(body).not.toHaveProperty('max_tokens')
    expect(body).not.toHaveProperty('temperature')
    expect(body.model).toBe('gpt-5.5')
  })

  it('forwards temperature when a host explicitly sets it', async () => {
    stubFetchWithChunks(['data: [DONE]\n\n'])
    await collect(new LLMService({ temperature: 0.35 }).stream(request, context))

    const [, init] = (globalThis.fetch as unknown as { mock: { calls: [string, RequestInit][] } })
      .mock.calls[0]!
    expect(JSON.parse(init.body as string).temperature).toBe(0.35)
  })

  it('treats a bad request as settled and keeps the reason for the console', async () => {
    // A misconfigured proxy returning 400 read as a generic retryable failure,
    // so the transcript offered a Try again that replayed the same bad request.
    // Production hit exactly this: the serverless handler still sent
    // `max_tokens`, which the model rejects.
    const providerDetail = "Unsupported parameter: 'max_tokens' is not supported with this model."
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(providerDetail, { status: 400 }))
    )

    const error = await collect(new LLMService().stream(request, context)).catch(
      (thrown: unknown) => thrown
    )

    expect(error).toMatchObject({
      publicError: { code: 'invalid-request', retryable: false },
    })
    // The reason is reachable for debugging, but never in the public message.
    expect((error as Error).cause).toMatchObject({ message: providerDetail })
    expect((error as { publicError: { message: string } }).publicError.message).not.toContain(
      'max_tokens'
    )
  })

  it('maps HTTP status without exposing the provider body', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('internal provider detail', { status: 429 }))
    )

    await expect(collect(new LLMService().stream(request, context))).rejects.toMatchObject({
      publicError: {
        code: 'rate-limited',
        message: 'Too many requests. Please wait and try again.',
        retryable: true,
      },
    })
  })

  it('treats an exhausted quota as settled rather than a retryable rate limit', async () => {
    // The provider reuses 429 for both throttling and a spent account balance.
    // Production served the second as "Too many requests. Please wait and try
    // again." with a Try again that could never succeed.
    const providerDetail = JSON.stringify({
      error: {
        code: 'credit_balance_exhausted',
        message: 'You have no credits remaining.',
        type: 'insufficient_quota',
      },
    })
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(providerDetail, { status: 429 }))
    )

    const error = await collect(new LLMService().stream(request, context)).catch(
      (thrown: unknown) => thrown
    )

    expect(error).toMatchObject({
      publicError: { code: 'quota-exceeded', retryable: false },
    })
    expect((error as Error).cause).toMatchObject({ message: providerDetail })
    expect((error as { publicError: { message: string } }).publicError.message).not.toContain(
      'credits'
    )
  })
})
