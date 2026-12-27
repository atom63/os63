// LLM Service for Agent Chat
// Handles API calls to OpenAI with streaming support

import type { AgentRunRequest, AgentTransport, AgentTransportEvent } from '@atom63/agent'
import { AgentTransportError } from '@atom63/agent'

export interface Message {
  content: string
  role: 'user' | 'assistant' | 'system'
}

export interface StreamOptions {
  onComplete: () => void
  onError: (error: Error) => void
  onToken: (token: string) => void
  /** Optional AbortSignal to cancel an in-flight stream. */
  signal?: AbortSignal
}

export interface LLMServiceOptions {
  /** Proxy endpoint that forwards to the model provider. */
  endpoint?: string
  /**
   * Output budget. Sent as `max_completion_tokens`, which every current model
   * accepts. On a reasoning model this budget is shared with the reasoning
   * tokens, so a tight value can be spent before any answer text is produced —
   * the run then finishes empty and the runtime reports `invalid-response`.
   */
  maxTokens?: number
  model?: string
  /**
   * Omitted from the request when unset. Reasoning models reject any value but
   * their default, so a host targeting one must not set this.
   */
  temperature?: number
}

const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.'

/**
 * The provider reuses 429 for throttling and for an account whose balance is
 * spent. Only the body separates them, so a spent balance would otherwise read
 * as a rate limit and offer a retry that can never succeed.
 */
function isQuotaExhausted(detail: string | undefined): boolean {
  if (!detail) return false
  return detail.includes('insufficient_quota') || detail.includes('credit_balance_exhausted')
}

/**
 * Map an HTTP status from the provider proxy to a public error. The provider
 * response body never reaches the public message — it may carry account or
 * prompt detail — but it is attached as the error `cause` so a developer can
 * read the real reason in the console instead of only "something went wrong".
 */
function mapHttpError(status: number, detail?: string): AgentTransportError {
  const options = detail ? { cause: new Error(detail) } : undefined

  if (status === 429) {
    if (isQuotaExhausted(detail)) {
      return new AgentTransportError(
        {
          code: 'quota-exceeded',
          message: 'The assistant is unavailable right now. Please check back later.',
          retryable: false,
        },
        options
      )
    }
    return new AgentTransportError(
      {
        code: 'rate-limited',
        message: 'Too many requests. Please wait and try again.',
        retryable: true,
      },
      options
    )
  }
  if (status === 401 || status === 403) {
    return new AgentTransportError(
      {
        code: 'unauthorized',
        message: 'Your session is no longer authorized. Please sign in again.',
        retryable: false,
      },
      options
    )
  }
  if (status === 408) {
    return new AgentTransportError(
      {
        code: 'timeout',
        message: 'The request timed out. Please try again.',
        retryable: true,
      },
      options
    )
  }
  if (status >= 500) {
    return new AgentTransportError(
      {
        code: 'network',
        message: 'The service is temporarily unavailable. Please try again.',
        retryable: true,
      },
      options
    )
  }
  // Any other 4xx is the request itself being wrong — a bad model parameter, a
  // malformed body. Retrying replays the same request and fails identically,
  // so it must not offer one. A misconfigured proxy returning 400 previously
  // read as a generic retryable failure with a Try again that could not work.
  if (status >= 400) {
    return new AgentTransportError(
      {
        code: 'invalid-request',
        message: 'This request could not be completed. Please contact support.',
        retryable: false,
      },
      options
    )
  }
  return new AgentTransportError(
    {
      code: 'unknown',
      message: GENERIC_ERROR_MESSAGE,
      retryable: true,
    },
    options
  )
}

/**
 * Build an `invalid-response` transport error. `detail` is kept only as the
 * error `cause` for debugging — it must never reach the public error message.
 */
function invalidResponse(detail: string): AgentTransportError {
  return new AgentTransportError(
    {
      code: 'invalid-response',
      message: GENERIC_ERROR_MESSAGE,
      retryable: true,
    },
    { cause: new Error(detail) }
  )
}

/**
 * Throw when a provider reports a failure inside the stream. A dropped error
 * event is worse than a thrown one: the stream simply ends, EOF synthesises a
 * `finish`, and the run completes as a successful — often empty — answer with
 * no error state and no retry control. The provider's own message is kept only
 * as the error `cause`; it can carry account or prompt detail.
 */
function throwIfProviderError(parsed: object, detail: string): void {
  if ('error' in parsed && parsed.error != null) {
    throw invalidResponse(`Provider reported an error: ${detail}`)
  }

  const type = (parsed as { type?: unknown }).type
  if (type === 'error' || type === 'response.failed' || type === 'response.incomplete') {
    throw invalidResponse(`Provider reported ${String(type)}: ${detail}`)
  }
}

/**
 * Extract a typed text-delta or finish event from a single decoded SSE
 * `data:` payload. Handles both the Chat Completions delta shape and the
 * Responses API `response.output_text.delta` / `response.completed` events,
 * since app proxies front either one.
 */
function extractEvent(parsed: unknown, runId: string, detail: string): AgentTransportEvent | null {
  if (typeof parsed !== 'object' || parsed === null) {
    return null
  }

  throwIfProviderError(parsed, detail)

  if ('choices' in parsed) {
    const choices = (parsed as { choices?: Array<{ delta?: { content?: string } }> }).choices
    const content = choices?.[0]?.delta?.content
    if (content) {
      return { delta: content, runId, type: 'text-delta' }
    }
    return null
  }

  const event = parsed as { delta?: unknown; type?: unknown }
  if (event.type === 'response.output_text.delta' && typeof event.delta === 'string') {
    return { delta: event.delta, runId, type: 'text-delta' }
  }
  if (event.type === 'response.completed') {
    return { runId, type: 'finish' }
  }
  return null
}

/**
 * Parse a single SSE line into a typed transport event. Ignores blank lines,
 * comments (`:`-prefixed), and non-`data:` fields (`event:`, `id:`, etc).
 * Throws an `AgentTransportError` for malformed `data:` JSON instead of
 * silently skipping it.
 */
function parseSSELine(rawLine: string, runId: string): AgentTransportEvent | null {
  const line = rawLine.trimEnd()
  if (line === '' || line.startsWith(':') || !line.startsWith('data:')) {
    return null
  }

  // The spec strips a single optional space after the field name, so
  // `data:{...}` and `data: {...}` carry the same value. Requiring the space
  // silently drops every event from a compliant server that omits it.
  const data = line.slice(5).replace(/^ /, '')
  if (data === '[DONE]') {
    return { runId, type: 'finish' }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(data)
  } catch {
    throw invalidResponse(`Received malformed SSE data: ${data}`)
  }

  return extractEvent(parsed, runId, data)
}

/**
 * Parse an OpenAI-compatible SSE response body into typed transport events.
 * Preserves `TextDecoder` streaming behavior across chunk boundaries so a
 * `data:` line split across two network reads is not dropped. Finishes
 * immediately on `[DONE]` or a Responses completion event, otherwise emits a
 * single synthetic `finish` at EOF.
 */
async function* parseOpenAICompatibleStream(
  body: ReadableStream<Uint8Array>,
  runId: string
): AsyncGenerator<AgentTransportEvent> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let pendingLine = ''
  let finished = false

  try {
    while (!finished) {
      const { done, value } = await reader.read()

      if (done) {
        // Flush any buffered multi-byte sequence and process the final
        // (possibly newline-less) remainder alongside it.
        const remainder = pendingLine + decoder.decode()
        for (const line of remainder.split('\n')) {
          if (finished) break
          const event = parseSSELine(line, runId)
          if (event) {
            yield event
            if (event.type === 'finish') finished = true
          }
        }
        break
      }

      const lines = (pendingLine + decoder.decode(value, { stream: true })).split('\n')
      pendingLine = lines.pop() ?? ''

      for (const line of lines) {
        const event = parseSSELine(line, runId)
        if (event) {
          yield event
          if (event.type === 'finish') {
            finished = true
            break
          }
        }
      }
    }

    if (!finished) {
      yield { runId, type: 'finish' }
    }
  } finally {
    reader.releaseLock()
  }
}

export class LLMService implements AgentTransport {
  private readonly endpoint: string
  private readonly maxTokens: number
  private readonly model: string
  private readonly temperature: number | undefined

  constructor(options: LLMServiceOptions = {}) {
    this.endpoint = options.endpoint ?? '/api/chat/completions'
    this.maxTokens = options.maxTokens ?? 4096
    this.model = options.model ?? 'gpt-5.5'
    this.temperature = options.temperature
  }

  /**
   * Typed transport stream — the source of truth for both the modern
   * `AgentTransport` runtime and the legacy `streamCompletion` callback API.
   */
  async *stream(
    request: AgentRunRequest,
    { signal }: { signal: AbortSignal }
  ): AsyncIterable<AgentTransportEvent> {
    // Route through server-side API to keep the key out of the client bundle
    const response = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        max_completion_tokens: this.maxTokens,
        messages: request.messages,
        model: this.model,
        stream: true,
        ...(this.temperature === undefined ? {} : { temperature: this.temperature }),
      }),
      signal,
    })

    if (!response.ok) {
      throw mapHttpError(response.status, await response.text().catch(() => ''))
    }
    if (!response.body) {
      throw invalidResponse('The response body was empty.')
    }

    yield { runId: request.runId, type: 'response-start' }
    yield* parseOpenAICompatibleStream(response.body, request.runId)
  }

  /**
   * Send a chat completion request with streaming. Kept for source
   * compatibility with existing callers — internally iterates the typed
   * `stream()` transport.
   */
  async streamCompletion(messages: Message[], options: StreamOptions): Promise<void> {
    const legacyRunId = `legacy-run_${globalThis.crypto.randomUUID()}`
    const controller = new AbortController()
    const forwardAbort = () => {
      controller.abort(options.signal?.reason)
    }
    options.signal?.addEventListener('abort', forwardAbort, { once: true })
    // `addEventListener` never fires for a signal that was already aborted
    // before this call, so forward that state explicitly.
    if (options.signal?.aborted) {
      forwardAbort()
    }

    try {
      for await (const event of this.stream(
        {
          // The legacy API carries plain text; the transport reads it as one text part.
          messages: messages.map(message => ({
            ...message,
            parts: [{ text: message.content, type: 'text' as const }],
          })),
          runId: legacyRunId,
          threadId: 'legacy-thread',
        },
        { signal: controller.signal }
      )) {
        if (event.type === 'text-delta') options.onToken(event.delta)
        if (event.type === 'finish') options.onComplete()
      }
    } catch (error) {
      // Intentional aborts don't surface as errors — the caller initiated
      // the cancellation and already knows. Swallow silently so the chat
      // UI doesn't flash an "error" state on a user-initiated stop.
      if (!controller.signal.aborted) {
        const publicError =
          error instanceof AgentTransportError
            ? error.publicError
            : {
                code: 'unknown' as const,
                message: GENERIC_ERROR_MESSAGE,
                retryable: true,
              }
        options.onError(new Error(publicError.message))
      }
    } finally {
      options.signal?.removeEventListener('abort', forwardAbort)
    }
  }

  /**
   * Get a simple non-streaming completion
   */
  getCompletion(messages: Message[]): Promise<string> {
    return new Promise((resolve, reject) => {
      let fullResponse = ''

      this.streamCompletion(messages, {
        onToken: token => {
          fullResponse += token
        },
        onComplete: () => {
          resolve(fullResponse)
        },
        onError: error => {
          reject(error)
        },
      }).catch((error: unknown) => {
        // streamCompletion routes stream failures through onError, but a throw
        // from inside a callback (or from onError itself) would escape as an
        // unhandled rejection and leave this promise pending forever.
        reject(error instanceof Error ? error : new Error('Unknown error'))
      })
    })
  }
}

// Singleton instance
export const llm = new LLMService()
