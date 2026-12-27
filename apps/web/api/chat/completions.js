const MODEL = 'gpt-5.5'
const MAX_OUTPUT_TOKENS = 4096
const MAX_MESSAGES_LENGTH = 100_000

/**
 * True when the browser says the request comes from this deployment's own page. The route spends the owner's
 * provider balance, so no other site may call it. A script can forge the header: this stops other pages, and the
 * fixed model and the caps below bound what a forged call can spend.
 */
function isSameOrigin(req) {
  try {
    return new URL(req.headers.origin).host === req.headers.host
  } catch {
    return false
  }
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
  if (JSON.stringify(body.messages).length > MAX_MESSAGES_LENGTH) {
    return res.status(413).json({ error: 'The conversation is too long' })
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
