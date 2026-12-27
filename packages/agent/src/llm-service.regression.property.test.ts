/**
 * Property tests for bugs already fixed in the LLM transport.
 *
 * Each block names the pull request that fixed the bug and states the property
 * the fix restored, then checks it over generated inputs instead of the one
 * example that broke in production.
 */
import fc from 'fast-check'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AgentRunRequest, AgentTransportEvent } from '@atom63/agent'
import { LLMService } from './llm-service'

const encoder = new TextEncoder()

async function drain(iterable: AsyncIterable<AgentTransportEvent>): Promise<void> {
  for await (const _event of iterable) {
    // Only the failure matters here.
  }
}

const request: AgentRunRequest = {
  messages: [{ content: 'Hi', parts: [{ text: 'Hi', type: 'text' }], role: 'user' }],
  runId: 'run-1',
  threadId: 'thread-1',
}
const context = { signal: new AbortController().signal }

type PublicError = { code: string; message: string; retryable: boolean }

async function failWith(status: number, body: string) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(body, { status }))
  )
  const error = await drain(new LLMService().stream(request, context)).then(
    () => undefined,
    (thrown: unknown) => thrown as Error & { publicError: PublicError }
  )
  vi.unstubAllGlobals()
  if (!error) throw new Error(`HTTP ${status} did not fail the run`)
  return error
}

/** A provider body: free text, optionally carrying a quota marker somewhere inside. */
const providerBody = (withQuotaMarker: boolean) =>
  fc
    .tuple(
      fc.string({ maxLength: 40 }),
      fc.constantFrom('insufficient_quota', 'credit_balance_exhausted'),
      fc.string({ maxLength: 40 })
    )
    .map(([before, marker, after]) => (withQuotaMarker ? before + marker + after : before + after))
    .filter(
      body =>
        withQuotaMarker ||
        (!body.includes('insufficient_quota') && !body.includes('credit_balance_exhausted'))
    )

/** A secret-looking token that cannot occur by chance in a fixed public message. */
const secret = fc.stringMatching(/^[a-z0-9]{12,24}$/).map(token => `sk-${token}`)

describe('LLMService regression properties', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  // #375: the provider answers 429 both when throttling and when the balance is
  // spent. A spent balance was shown as "Too many requests" with a Try again
  // that could never succeed.
  it('#375 a 429 is settled quota-exceeded exactly when the body names an exhausted quota', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.boolean().chain(exhausted => fc.tuple(fc.constant(exhausted), providerBody(exhausted))),
        async ([exhausted, body]) => {
          const { publicError } = await failWith(429, body)
          if (exhausted) {
            expect(publicError).toMatchObject({ code: 'quota-exceeded', retryable: false })
          } else {
            expect(publicError).toMatchObject({ code: 'rate-limited', retryable: true })
          }
        }
      ),
      { numRuns: 60 }
    )
  })

  // #337 and #375: the provider body may carry account or prompt detail, so it
  // reaches the console as the error cause and never the public message.
  // #337 also made a plain 4xx settled: retrying replays the same bad request.
  it('#337 no HTTP failure leaks the provider body, and a plain 4xx never offers a retry', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.integer({ min: 400, max: 599 }),
        secret,
        fc.string({ maxLength: 30 }),
        async (status, token, padding) => {
          const body = `${padding}${token}${padding}`
          const error = await failWith(status, body)
          expect(error.publicError.message).not.toContain(token)
          expect(error.message).not.toContain(token)
          expect(error.cause).toMatchObject({ message: body })
          const transient = status === 408 || status === 429 || status >= 500
          if (!transient) expect(error.publicError.retryable).toBe(false)
        }
      ),
      { numRuns: 80 }
    )
  })

  // #131: network chunks split SSE lines anywhere, and a line cut in two lost
  // its text. The streamed answer must not depend on where the chunks break.
  it('#131 the completion text is the same however the SSE stream is chunked', async () => {
    const token = fc.string({ minLength: 1, maxLength: 20, unit: 'grapheme' })
    await fc.assert(
      fc.asyncProperty(
        fc.array(token, { minLength: 1, maxLength: 8 }),
        fc.array(fc.nat(), { maxLength: 12 }),
        async (tokens, rawCuts) => {
          const body =
            tokens
              .map(content => `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`)
              .join('') + 'data: [DONE]\n\n'
          const bytes = encoder.encode(body)
          const cuts = [...new Set(rawCuts.map(cut => cut % (bytes.length + 1)))].sort(
            (a, b) => a - b
          )
          const bounds = [0, ...cuts, bytes.length]
          const chunks: Uint8Array[] = []
          for (let i = 0; i < bounds.length - 1; i++) {
            chunks.push(bytes.slice(bounds[i], bounds[i + 1]))
          }
          vi.stubGlobal(
            'fetch',
            vi.fn(
              async () =>
                new Response(
                  new ReadableStream<Uint8Array>({
                    start(controller) {
                      for (const chunk of chunks) controller.enqueue(chunk)
                      controller.close()
                    },
                  }),
                  { status: 200 }
                )
            )
          )
          const text = await new LLMService().getCompletion([{ role: 'user', content: 'Hi' }])
          expect(text).toBe(tokens.join(''))
        }
      ),
      { numRuns: 100 }
    )
  })
})
