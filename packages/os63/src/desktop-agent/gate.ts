/** Lets the agent go on, holds it while the person has the desktop, and ends it for good. */
export class AgentGate {
  readonly #controller = new AbortController()
  readonly #interrupts = new Set<() => void>()
  #holds = 0
  #hold: { open: () => void; promise: Promise<void> } | null = null

  get isHeld(): boolean {
    return this.#hold !== null
  }

  /** How many times the person took the desktop so far. */
  get holds(): number {
    return this.#holds
  }

  get signal(): AbortSignal {
    return this.#controller.signal
  }

  hold(): void {
    if (this.#hold || this.signal.aborted) return
    let open = () => {}
    const promise = new Promise<void>(resolve => {
      open = resolve
    })
    this.#hold = { open, promise }
    this.#holds += 1
    this.#interrupt()
  }

  release(): void {
    this.#hold?.open()
    this.#hold = null
  }

  stop(): void {
    this.#controller.abort(new DOMException('The agent was stopped', 'AbortError'))
    this.#interrupt()
    this.release()
  }

  /** Runs something at once when the agent is held or stopped, such as letting go of a window. Returns how to take it back. */
  onInterrupt(run: () => void): () => void {
    this.#interrupts.add(run)
    return () => void this.#interrupts.delete(run)
  }

  /** Every action waits here first. Throws once the agent is stopped. */
  async pass(): Promise<void> {
    while (this.#hold) await this.#hold.promise
    this.signal.throwIfAborted()
  }

  /** Waits a while, and through a hold that begins meanwhile. */
  async wait(ms: number): Promise<void> {
    await this.pass()
    await new Promise<void>(resolve => {
      const done = () => {
        clearTimeout(timer)
        this.signal.removeEventListener('abort', done)
        resolve()
      }
      const timer = setTimeout(done, ms)
      this.signal.addEventListener('abort', done)
    })
    await this.pass()
  }

  #interrupt(): void {
    for (const run of [...this.#interrupts]) run()
  }

  /** Waits until something is on the page. Null when it does not come in time. */
  async until<Value>(read: () => Value | null | undefined, ms = 3000): Promise<Value | null> {
    const end = performance.now() + ms
    for (;;) {
      const value = read()
      if (value !== null && value !== undefined) return value
      if (performance.now() > end) return null
      await this.wait(40)
    }
  }
}
