/**
 * True when the browser says the request comes from this deployment's own page. The routes spend the owner's
 * provider balance, so no other site may call them. A script can forge the header: this stops other pages, and the
 * fixed model, the caps and the limits bound what forged calls can spend.
 */
export function isSameOrigin(req) {
  try {
    return new URL(req.headers.origin).host === req.headers.host
  } catch {
    return false
  }
}

/**
 * Counts calls by visitor address. The counter returns the seconds to wait, or 0 when a call may go ahead. The counts
 * live in this server instance's memory, so they need no database, but each instance counts for itself and a new one
 * starts at zero. The total holds when one caller switches addresses. Vercel sets `x-forwarded-for` itself, so it
 * can't be forged.
 */
export function createLimit({ perVisitor, total = Infinity, windowMs }) {
  const calls = new Map()
  let startedAt = 0
  let all = 0

  return req => {
    const now = Date.now()
    if (now - startedAt >= windowMs) {
      calls.clear()
      startedAt = now
      all = 0
    }

    const visitor = req.headers['x-forwarded-for'] ?? 'unknown'
    const made = calls.get(visitor) ?? 0
    if (made >= perVisitor || all >= total) return Math.ceil((startedAt + windowMs - now) / 1000)

    calls.set(visitor, made + 1)
    all += 1
    return 0
  }
}
