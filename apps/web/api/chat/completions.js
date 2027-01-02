const MODEL = 'gpt-5.5'
const MAX_OUTPUT_TOKENS = 4096
const MAX_MESSAGES_LENGTH = 100_000
const MAX_TOOLS = 32
const RATE_WINDOW_MS = 10 * 60_000
const MAX_PER_VISITOR = 30
const MAX_IN_TOTAL = 200

/** The calls sent to the provider in the current window, by visitor address. */
const usage = { calls: new Map(), startedAt: 0, total: 0 }

/**
 * True when the browser says the request comes from this deployment's own page. The route spends the owner's
 * provider balance, so no other site may call it. A script can forge the header: this stops other pages, and the
 * fixed model, the caps and the rate limit below bound what forged calls can spend.
 */
function isSameOrigin(req) {
  try {
    return new URL(req.headers.origin).host === req.headers.host
  } catch {
    return false
  }
}

/**
 * Counts a call and returns the seconds to wait, or 0 when it may go ahead. The counts live in this server
 * instance's memory, so they need no database, but each instance counts for itself and a new one starts at zero.
 * The total holds when one caller switches addresses. Vercel sets `x-forwarded-for` itself, so it can't be forged.
 */
function secondsToWait(req) {
  const now = Date.now()
  if (now - usage.startedAt >= RATE_WINDOW_MS) {
    usage.calls.clear()
    usage.startedAt = now
    usage.total = 0
  }

  const visitor = req.headers['x-forwarded-for'] ?? 'unknown'
  const calls = usage.calls.get(visitor) ?? 0
  if (calls >= MAX_PER_VISITOR || usage.total >= MAX_IN_TOTAL) {
    return Math.ceil((usage.startedAt + RATE_WINDOW_MS - now) / 1000)
  }

  usage.calls.set(visitor, calls + 1)
  usage.total += 1
  return 0
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  if (!isSameOrigin(req)) {
    return res.status(403).json({ error: 'Forbidden' })
  }

  const apiKey = process.env.OPENAI_API_KEY

  if (!apiKey) {
    return res.status(500).json({ error: 'OpenAI API key not configured' })
  }

  let body = req.body
  if (typeof body === 'string' && body) {
    try {
      body = JSON.parse(body)
    } catch {
      return res.status(400).json({ error: 'Invalid JSON body' })
    }
  }

  if (!Array.isArray(body?.messages)) {
    return res.status(400).json({ error: 'messages must be an array' })
  }
  // Tools are for the desktop agent, which stays off until the owner turns it on: each of its tasks is many calls.
  const tools =
    process.env.OS63_AGENT_ENABLED === 'true' && Array.isArray(body.tools) ? body.tools : undefined
  if (tools && tools.length > MAX_TOOLS) {
    return res.status(413).json({ error: 'Too many tools' })
  }
  if (JSON.stringify([body.messages, tools]).length > MAX_MESSAGES_LENGTH) {
    return res.status(413).json({ error: 'The conversation is too long' })
  }

  const wait = secondsToWait(req)
  if (wait > 0) {
    res.setHeader('Retry-After', String(wait))
    return res.status(429).json({ error: 'Too many requests' })
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: body.messages,
        stream: body.stream ?? true,
        // Reasoning models reject `max_tokens` outright and reject any
        // temperature but their default, so this forwards the modern budget
        // parameter and passes temperature through only when the caller sets
        // one. `max_tokens` is still accepted from older callers.
        max_completion_tokens: Math.min(
          body.max_completion_tokens ?? body.max_tokens ?? MAX_OUTPUT_TOKENS,
          MAX_OUTPUT_TOKENS
        ),
        ...(tools ? { tools } : {}),
        ...(body.temperature === undefined ? {} : { temperature: body.temperature }),
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      return res.status(response.status).json({
        error: `OpenAI API error: ${errorText}`,
      })
    }

    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')

    const reader = response.body.getReader()
    const push = async () => {
      while (true) {
        const { done, value } = await reader.read()
        if (done) {
          res.end()
          break
        }
        res.write(value)
      }
    }

    await push()
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
}
