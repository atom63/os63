import type { AgentLedgerSource } from './types'

interface Change {
  after: unknown
  before: unknown
}

/** Remembers what the agent changed, and never what the person did, so only the agent's part is put back. */
export class AgentLedger {
  readonly #entries: {
    changes: Map<string, Change>
    last: ReadonlyMap<string, unknown>
    source: AgentLedgerSource
  }[]

  /** What the person changed while it ran. */
  readonly #personal = new Set<string>()

  constructor(sources: readonly AgentLedgerSource[]) {
    this.#entries = sources.map(source => ({ changes: new Map(), last: source.read(), source }))
  }

  /** Takes what changed since the last call as the agent's doing. */
  record(): void {
    this.#compare((changes, key, before, after) => {
      const first = changes.get(key)
      changes.set(key, { after, before: first ? first.before : before })
    })
  }

  /** Takes what changed since the last call as the person's, who keeps it. */
  skip(): void {
    this.#compare((changes, key) => {
      changes.delete(key)
      this.#personal.add(key)
    })
  }

  get hasChanges(): boolean {
    return this.#entries.some(({ changes, source: { isSame = Object.is } }) =>
      [...changes.values()].some(({ after, before }) => !isSame(before, after))
    )
  }

  /** Puts back what is still as the agent left it. `between` runs after each source, such as to let the page follow. */
  async putBack(between: () => Promise<void> = async () => {}): Promise<void> {
    // What changed since it ended is the person's too.
    const personal = new Set(this.#personal)
    for (const { last, source } of this.#entries) {
      const { isSame = Object.is } = source
      const now = source.read()
      for (const [key, value] of last) if (!isSame(value, now.get(key))) personal.add(key)
    }
    // Read before anything is written: putting one thing back can move another, such as a window in a new system.
    const writes = this.#entries.map(({ changes, source }) => {
      const { isSame = Object.is } = source
      const now = source.read()
      const values = new Map<string, unknown>()
      for (const [key, { after, before }] of changes) {
        if (!isSame(now.get(key), after) || isSame(before, after)) continue
        const isInUse =
          before === undefined && source.getLinks?.(after).some(link => personal.has(link))
        if (!isInUse) values.set(key, before)
      }
      changes.clear()
      return { source, values }
    })
    for (const { source, values } of writes) {
      if (values.size === 0) continue
      source.write(values)
      await between()
    }
  }

  #compare(
    onChange: (changes: Map<string, Change>, key: string, before: unknown, after: unknown) => void
  ): void {
    for (const entry of this.#entries) {
      const { isSame = Object.is } = entry.source
      const now = entry.source.read()
      for (const key of new Set([...entry.last.keys(), ...now.keys()])) {
        const before = entry.last.get(key)
        const after = now.get(key)
        if (!isSame(before, after)) onChange(entry.changes, key, before, after)
      }
      entry.last = now
    }
  }
}
