import fc from 'fast-check'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

let handler

function createResponse() {
  return {
    end: vi.fn(),
    json: vi.fn(),
    setHeader: vi.fn(),
    status: vi.fn().mockReturnThis(),
    write: vi.fn(),
  }
}

const headers = { host: 'os.example', origin: 'https://os.example' }

const optional = arbitrary => fc.option(arbitrary, { nil: undefined })

// The rate limit counts in module memory: every test starts with a fresh server instance.
beforeEach(async () => {
  vi.resetModules()
  handler = (await import('./completions.js')).default
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

// #337: the serverless handler rebuilt the provider request with
// `max_tokens: 2048` and `temperature: 0.7`, which gpt-5.5 rejects, so every
// production send failed. Whatever an older or newer client sends, the request
// that reaches the provider must never carry `max_tokens`, must keep the
// client's token budget up to the cap, and must carry a temperature only when the client set one.
it('#337 the OS63 chat proxy never forwards max_tokens or an unasked temperature', async () => {
  vi.stubEnv('OPENAI_API_KEY', 'test-key')
  await fc.assert(
    fc.asyncProperty(
      fc.record(
        {
          max_completion_tokens: optional(fc.integer({ min: 1, max: 32_000 })),
          max_tokens: optional(fc.integer({ min: 1, max: 32_000 })),
          temperature: optional(fc.double({ min: 0, max: 2, noNaN: true })),
          stream: optional(fc.boolean()),
        },
        { requiredKeys: [] }
      ),
      fc.boolean(),
      fc.ipV4(),
      async (fields, asString, visitor) => {
        const provider = vi.fn().mockResolvedValue(new Response('', { status: 200 }))
        vi.stubGlobal('fetch', provider)
        const clientBody = { messages: [{ content: 'Hi', role: 'user' }], ...fields }

        await handler(
          {
            body: asString ? JSON.stringify(clientBody) : clientBody,
            headers: { ...headers, 'x-forwarded-for': visitor },
            method: 'POST',
          },
          createResponse()
        )

        const sent = JSON.parse(provider.mock.calls[0][1].body)
        expect(sent).not.toHaveProperty('max_tokens')
        expect(sent.max_completion_tokens).toBe(
          Math.min(fields.max_completion_tokens ?? fields.max_tokens ?? 4096, 4096)
        )
        if (fields.temperature === undefined) expect(sent).not.toHaveProperty('temperature')
        else expect(sent.temperature).toBe(fields.temperature)
      }
    ),
    { numRuns: 120 }
  )
})

// The route answered every site (CORS `*`) with any model on the owner's key.
it('the OS63 chat proxy spends the key only for its own page, on its own model', async () => {
  vi.stubEnv('OPENAI_API_KEY', 'test-key')
  const provider = vi.fn().mockImplementation(async () => new Response('', { status: 200 }))
  vi.stubGlobal('fetch', provider)
  const send = async (requestHeaders, body) => {
    const response = createResponse()
    await handler({ body, headers: requestHeaders, method: 'POST' }, response)
    return response
  }
  const messages = [{ content: 'Hi', role: 'user' }]

  for (const origin of [
    undefined,
    'null',
    'https://evil.example',
    'https://os.example.evil.example',
  ]) {
    const response = await send({ host: 'os.example', origin }, { messages })
    expect(response.status).toHaveBeenCalledWith(403)
    expect(response.setHeader).not.toHaveBeenCalled()
  }
  expect((await send(headers, {})).status).toHaveBeenCalledWith(400)
  const long = [{ content: 'x'.repeat(200_000), role: 'user' }]
  expect((await send(headers, { messages: long })).status).toHaveBeenCalledWith(413)
  expect(provider).not.toHaveBeenCalled()

  await send(headers, { messages, model: 'an-expensive-model' })
  expect(JSON.parse(provider.mock.calls[0][1].body).model).toBe('gpt-5.5')
})

// One script with a forged origin could spend the balance as fast as the provider answered.
it('the OS63 chat proxy limits each visitor and all visitors together, then starts over', async () => {
  vi.useFakeTimers()
  vi.stubEnv('OPENAI_API_KEY', 'test-key')
  const provider = vi.fn().mockImplementation(async () => new Response('', { status: 200 }))
  vi.stubGlobal('fetch', provider)
  const send = async visitor => {
    const response = createResponse()
    const body = { messages: [{ content: 'Hi', role: 'user' }] }
    const requestHeaders = { ...headers, 'x-forwarded-for': visitor }
    await handler({ body, headers: requestHeaders, method: 'POST' }, response)
    return response
  }

  for (let call = 0; call < 40; call += 1) await send('198.51.100.1')
  expect(provider).toHaveBeenCalledTimes(30)
  const refused = await send('198.51.100.1')
  expect(refused.status).toHaveBeenCalledWith(429)
  expect(refused.setHeader).toHaveBeenCalledWith('Retry-After', '600')

  for (let call = 0; call < 300; call += 1) await send(`203.0.113.${call}`)
  expect(provider).toHaveBeenCalledTimes(200)

  vi.advanceTimersByTime(10 * 60_000)
  await send('198.51.100.1')
  expect(provider).toHaveBeenCalledTimes(201)
})

// The desktop agent's tools make one request many, so they stay off until the owner turns them on.
it('the OS63 chat proxy forwards tools only where the agent is turned on', async () => {
  vi.stubEnv('OPENAI_API_KEY', 'test-key')
  const provider = vi.fn().mockImplementation(async () => new Response('', { status: 200 }))
  vi.stubGlobal('fetch', provider)
  const body = { messages: [{ content: 'Hi', role: 'user' }], tools: [{ type: 'function' }] }

  for (const enabled of [undefined, 'false', 'true']) {
    vi.stubEnv('OS63_AGENT_ENABLED', enabled)
    await handler({ body, headers, method: 'POST' }, createResponse())
  }
  const sent = provider.mock.calls.map(([, { body: json }]) => JSON.parse(json).tools)
  expect(sent).toEqual([undefined, undefined, body.tools])

  // They count towards the same limit as the messages.
  for (const tools of [Array(33).fill({}), [{ description: 'x'.repeat(100_001) }]]) {
    const response = createResponse()
    await handler({ body: { ...body, tools }, headers, method: 'POST' }, response)
    expect(response.status).toHaveBeenCalledWith(413)
  }
  expect(provider).toHaveBeenCalledTimes(3)
})
