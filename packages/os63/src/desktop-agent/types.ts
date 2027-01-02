import type { OsSystemId } from '../windowing'

/** Arguments of a tool, as a model writes them. */
export type AgentToolArgs = Record<string, unknown>

/** One thing the agent can do on the desktop. A suggested task and a model use the same ones. */
export interface AgentTool {
  description: string
  /** What the step is called while it runs. Without it the step is not listed. */
  describe?: (args: AgentToolArgs) => string
  name: string
  /** A JSON schema, which a model gets with the description. */
  parameters: Record<string, unknown>
  run: (args: AgentToolArgs) => Promise<unknown>
}

export interface AgentTaskContext {
  signal: AbortSignal
  system: OsSystemId
  tools: readonly Pick<AgentTool, 'description' | 'name' | 'parameters'>[]
  /** Uses a tool. It waits while the person has the desktop, and throws when the tool could not do it. */
  call: (name: string, args?: AgentToolArgs, label?: string) => Promise<unknown>
}

/** Works on the desktop, and answers with what it did. */
export type AgentTask = (context: AgentTaskContext) => Promise<string>

export interface AgentSuggestion {
  id: string
  run: AgentTask
  title: string
}

/** Something on the desktop the agent can change, by key, so that it can be put back. */
export interface AgentLedgerSource {
  /** Keys of any source this one shows or holds. What the agent added stays once the person changed one of them. */
  getLinks?: (value: unknown) => readonly string[]
  isSame?: (a: unknown, b: unknown) => boolean
  read: () => ReadonlyMap<string, unknown>
  /** A key whose value is undefined was not there before. */
  write: (values: ReadonlyMap<string, unknown>) => void
}

export interface DesktopAgentConfig {
  /** What the host keeps, such as its settings. Written before the windows are put back. */
  ledger?: readonly AgentLedgerSource[]
  /** Tasks with their steps written out. They need no model. */
  suggestions: readonly AgentSuggestion[]
  /** Works out the steps for a request in the person's own words. Without it only the suggestions are offered. */
  think?: (request: string) => AgentTask
  /** One line under the field for the person's own words, or in its place: what it does with them, or why it is not there. */
  thinkNote?: string
  /** Tools of the host, next to those of the desktop. */
  tools?: (hands: AgentHands) => readonly AgentTool[]
}

/** The agent's pointer and keyboard. */
export interface AgentHands {
  /** `beforeClick` runs at the moment of the press, and throws when it should not happen any more. */
  click: (element: Element, beforeClick?: () => void) => Promise<void>
  /** Presses at a point of an element, and lets go where `to` says by then. False when the person came in between. */
  drag: (handle: Element, from: ScreenPoint, to: () => ScreenPoint) => Promise<boolean>
  /** Brings the pointer over an element without pressing. */
  point: (element: Element) => Promise<void>
  /** Writes where the caret is. */
  type: (text: string, element: HTMLElement) => Promise<void>
}

export interface ScreenPoint {
  x: number
  y: number
}
