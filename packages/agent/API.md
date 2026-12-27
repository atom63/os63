# @atom63/agent-chat Public API

This file is the source-level snapshot of the package contract. If an export is
added, removed, or reclassified, update this file in the same change.

Classification:

- **Stable** — supported for new integrations and governed by semantic
  versioning.
- **Private** — implementation detail. Not importable through the export map and
  not covered by any compatibility promise.

## Runtime — `@atom63/agent`

The headless runtime is not in this package. `createAgentRuntime`,
`createAgentStore`, `getMessageText`, `AgentTransportError` and every runtime and
transport type come from the published `@atom63/agent` package (authored in
atom63-design-system), and `useOwnedAgentRuntime`, `useAgentChromeController`
and `DEFAULT_AGENT_CHROME_LABELS` from `@atom63/agent/react`. The design system's
Agent runtime pattern page documents the runtime commands, the state machine and
the transport contract. The sections below describe how this package's UI uses
that runtime.

## Stable Transport Imports — `@atom63/agent-chat`

The root entry is the built-in OpenAI-compatible streaming transport. It is
React-free.

| Export | Kind | Purpose |
|--------|------|---------|
| `LLMService` | class | Streaming transport for an OpenAI-compatible endpoint; implements `AgentTransport` from `@atom63/agent` |
| `llm` | const | Shared default `LLMService` instance pointed at the host proxy |
| `LLMServiceOptions` | type | Endpoint, model, temperature, and token limits |
| `Message`, `StreamOptions` | type | Transport-level request contracts |

## Stable React Imports — `@atom63/agent-chat/react`

| Export | Kind | Purpose |
|--------|------|---------|
| `AgentChatCore` | component | Full chat surface; accepts an explicit `runtime` |
| `AgentSidePanel` | component | `AgentChatCore` in docked side-rail chrome |
| `AgentChrome` | component | Chrome root: owns one chrome controller and the clear-confirmation dialog root |
| `AgentChromeHeader`, `AgentChromeIdentity`, `AgentChromeActions`, `AgentChromeBody` | component | Neutral chrome anatomy — no material, width, radius, or placement |
| `AgentChromeClear`, `AgentChromeClose` | component | The two chrome actions; Clear is the confirmation trigger |
| `AgentClearOverlay` | component | Default contained, labelled `alertdialog` clear confirmation |
| `ChatInput` | component | Standalone composer for hosts assembling custom layouts |
| `ChatMessageComponent`, `MessageBubble`, `SuggestedPrompts` | component | Presentation pieces |
| `preloadMarkdownRenderer` | function | Starts loading the lazy markdown renderer before the first message, so a chat surface about to open skips the "Loading..." fallback |
| `AgentChatCoreProps`, `AgentChatPresentationProps`, `AgentSidePanelProps`, `AgentSidePanelChromeProps`, `ChatInputProps` | type | Component contracts |
| `AgentChromeProps`, `AgentChromeHeaderProps`, `AgentChromeIdentityProps`, `AgentChromeActionsProps`, `AgentChromeActionProps`, `AgentChromeCloseProps`, `AgentChromeBodyProps`, `AgentClearOverlayProps` | type | Chrome primitive contracts |
| `AgentAssistantPresentation`, `AgentRenderableSlot`, `AgentSlotRenderer`, `ChatLinkRenderer`, `ChatWidgetDefinition` | type | Host rendering contracts |

### Widget registry rules

`widgetRegistry` entries resolve lazily and their loaded components are cached
in a `WeakMap` **keyed by the definition object itself**, not by `id`. Two hosts
may register the same `id` with different components, and identity keying is what
keeps them from serving each other's component.

Consequence for hosts: **the registry array and its definition objects must be
referentially stable.** Build the registry at module scope, or memoize it. A
registry rebuilt inline during render produces new definition identities on every
render, defeats the cache, and re-imports every widget component.

## Chrome Contract — `@atom63/agent-chat/react`

The controller, `useAgentChromeController`, comes from `@atom63/agent/react`; the
chrome primitives below come from this package.

The chrome system is **behavior and semantic anatomy only**. The package owns
identity hierarchy, action visibility, status language, clear semantics, labels,
and the accessible confirmation. The host owns placement, breakpoints, portals,
window management, dock morphing, material, radius, shadow, and width.

### Controller

```ts
useAgentChromeController({ runtime, labels? }): AgentChromeController
```

The returned controller is memoized: its identity changes only when a value or
command it exposes changes, so hosts can pass it through context or into
dependency arrays without churn. Pass a stable `labels` object (module scope or
memoized) to keep that guarantee.

| Member | Kind | Behavior |
|--------|------|----------|
| `showClear` | `boolean` | `messageCount > 0`. An empty thread offers no destructive action |
| `canClear` | `boolean` | `showClear` and status is `idle` or `error`. Clear stays mounted during a run so the header cannot reflow mid-stream |
| `clearConfirmationOpen` | `boolean` | Confirmation visibility. Starts `false`, force-closed when status becomes `submitted`, `streaming`, or `disposed`, and reset when the `runtime` identity changes so a confirmation cannot transfer to a new conversation |
| `requestClear()` | command | Opens the confirmation; no-ops unless `canClear` |
| `cancelClear()` | command | Closes without touching the transcript |
| `confirmClear()` | command | Closes, then `runtime.clear()`. No-ops on a disposed runtime |
| `runtimeStatus` | `AgentRuntimeStatus` | The raw status, for hosts writing their own copy |
| `statusLabel` | `string \| null` | `submittedStatus` / `streamingStatus` / `errorStatus`, or `null` when idle or disposed |
| `messageCount` | `number` | Whole transcript length, including the assistant placeholder |
| `userMessageCount` | `number` | User turns only — the count a "3 messages" summary should read |
| `labels` | `AgentChromeLabels` | `DEFAULT_AGENT_CHROME_LABELS` merged with the caller's overrides |

`AgentChromeLabels` keys: `cancel`, `clear`, `clearConfirm`, `clearDescription`,
`clearTitle`, `close`, `errorStatus`, `streamingStatus`, `submittedStatus`. Every
one is replaceable; `DEFAULT_AGENT_CHROME_LABELS` is exported so a host can
extend rather than restate them.

### Primitives

| Component | Props beyond its element props | Rendered contract |
|-----------|-------------------------------|-------------------|
| `AgentChrome` | `runtime` (required), `labels?` | `data-slot="agent-chrome"`; focusable root (`tabIndex={-1}`) that is also the confirmation's portal container and focus fallback. Provides chrome context, **not** runtime context |
| `AgentChromeHeader` | — | `data-slot="agent-chrome-header"`; height reads `--agent-chrome-header-height`, then `--agent-side-panel-header-height`, then `3.5rem` |
| `AgentChromeIdentity` | `title` (required), `context?`, `showRuntimeStatus?`, `leading?`, `accessory?`, `headingLevel?` (`2 \| 3 \| 4`, default `2`), `titleClassName?`, `contextClassName?` | `data-slot="agent-chrome-identity"`; heading is `data-slot="agent-chrome-title"`, subtitle is `data-slot="agent-chrome-context"` and carries `data-status` while showing status |
| `AgentChromeActions` | — | `data-slot="agent-chrome-actions"`; applies the coarse-pointer target floor to direct button children |
| `AgentChromeClear` | `showLabel?` + `ButtonProps` minus `children`/`onClick` | Renders `null` unless `showClear`; `disabled` unless `canClear`; it is the dialog trigger, so the controller decides whether the confirmation opens. Renders no confirmation itself — pair it with `AgentClearOverlay` or a host-owned dialog |
| `AgentChromeClose` | `onClose` (required), `showLabel?` + the same `ButtonProps` subset | Always rendered when composed; calls `onClose` and nothing else |
| `AgentChromeBody` | — | `data-slot="agent-chrome-body"`; the scrollable/flex region the transcript fills |
| `AgentClearOverlay` | Base UI `Dialog.Popup` props minus `children`, `render`, `initialFocus`, `finalFocus`, `onKeyDown` | `data-slot="agent-clear-dialog"`, with `agent-clear-backdrop` and `agent-clear-viewport` siblings |

`Button` mirrors a supplied `data-slot` onto `data-trigger-slot` and keeps its own
root `data-slot="button"`, so the two chrome actions are addressable in tests and
host CSS as `[data-trigger-slot="agent-chrome-clear"]` and
`[data-trigger-slot="agent-chrome-close"]`.

### Blessed composition — `AgentSidePanel`

`AgentSidePanel` is the supported convenience composition and is built from the
same primitives. Its API, `--agent-side-panel-header-height` variable, outer
`data-slot="agent-side-panel"` element, `side` border, and `headerAccessory` slot
are unchanged.

```tsx
<AgentSidePanel
  context="Design system"
  onClose={close}
  runtime={runtime}
  showRuntimeStatus
  welcomeMessage="Ask about the design system."
/>
```

### Custom card composition

```tsx
<AgentChrome className="size-full" runtime={runtime}>
  <AgentChromeHeader>
    <AgentChromeIdentity
      context="Help"
      showRuntimeStatus
      title="Chat with A63"
      titleClassName="font-secondary text-lg"
    />
    <AgentChromeActions>
      <AgentChromeClear />
      <AgentChromeClose onClose={onClose} />
    </AgentChromeActions>
  </AgentChromeHeader>
  <AgentChromeBody>
    <AgentChatCore runtime={runtime} />
  </AgentChromeBody>
  <AgentClearOverlay />
</AgentChrome>
```

The rounded material, backdrop, shadow, and morph motion stay in the host's own
wrapper. Nothing in the chrome sets them.

### Controller-only composition (OS windows)

A host whose shell already owns identity should not mount a second Agent header.
Consume the controller and map it onto native chrome:

```tsx
const chrome = useAgentChromeController({ labels: chromeLabels, runtime })

{chrome.messageCount > 0 && (
  <WindowToolbar
    left={<span>{`${chrome.userMessageCount} messages`}</span>}
    right={
      chrome.showClear ? (
        <Button disabled={!chrome.canClear} onClick={chrome.requestClear} type="button">
          {chrome.labels.clear}
        </Button>
      ) : null
    }
  />
)}

<WindowDialog
  cancelLabel={chrome.labels.cancel}
  confirmLabel={chrome.labels.clearConfirm}
  description={chrome.labels.clearDescription}
  onConfirm={chrome.confirmClear}
  onOpenChange={open => { if (!open) chrome.cancelClear() }}
  open={chrome.clearConfirmationOpen}
  title={chrome.labels.clearTitle}
  variant="destructive"
/>
```

The host may own the confirmation *presentation*; the controller stays the single
source of clear state and labels.

### Placement, material, and lifetime are host-owned

- The package contains **no viewport breakpoint and no fixed width**. A rail, a
  card, a window, and a full-screen sheet are all the same chrome in a different
  box.
- `AgentChrome`, `AgentChatCore`, and host adapters receive the same runtime
  explicitly. No implicit runtime context can fork their state identity.
- Chrome never disposes a runtime. Unmounting chrome ends a presentation, not a
  conversation.

### Status visibility

`showRuntimeStatus` substitutes `statusLabel` for `context` in the identity
subtitle while a run is submitted, streaming, or failed, and hands the row back to
`context` when it settles. This is **visible only**. `AgentChatCore` owns the sole
`role="status"` live region, and chrome adds no second announcement.

### Clear and close semantics

- Clear is a two-step destructive action: `requestClear()` then `confirmClear()`.
  Nothing is cleared until confirmation, and the confirmation cannot be opened
  while a run is in flight.
- A run that starts while the confirmation is open force-closes it, so a stale
  confirm cannot land on a newer transcript.
- `confirmClear()` on a disposed runtime is a no-op rather than a throw, so a
  confirmation racing unmount is safe.
- Close is dismissal only. `AgentChromeClose` calls `onClose`; it never clears,
  never disposes, and never mutates the runtime. Discarding a transcript stays an
  explicit host decision (see Runtime Ownership).

### Coarse-pointer targets

The icon sizes chrome uses undercut the 44×44 minimum touch target, so both
package actions carry `pointer-coarse:min-h-11` / `pointer-coarse:min-w-11`, and
`AgentChromeActions` applies the same floor to direct `button` /
`[data-button]` children a host adds.

### Confirmation and focus behavior

- `AgentChromeClear` is only the trigger. Compose it with `AgentClearOverlay`
  for the default confirmation presentation; a controller-only integration
  (OS63's window) supplies its own dialog instead.
- The default overlay is a Base UI `Dialog` root with `modal="trap-focus"` and
  `disablePointerDismissal`, and a Popup carrying an explicit
  `role="alertdialog"`. `AlertDialogRoot` is not used because it forces
  `modal={true}`, which locks the whole document's scroll for a confirmation that
  covers one contained surface.
- The confirmation is **focus-contained and host-local, not page-modal**. Focus
  is trapped, content outside the popup is `aria-hidden`, and Escape cancels —
  but page scroll is never locked and pointer interaction outside the host
  surface stays available, so the popup deliberately carries no `aria-modal`.
- The portal container is the chrome root — rendered `display: contents` so it
  adds no layout box — and the confirmation therefore covers the agent surface
  only: a docked rail confirming its own clear does not black out the page.
  Because that container is an ancestor, the confirmation must start closed on
  first render; the controller guarantees this by initialising
  `clearConfirmationOpen` to `false`.
- Focus enters on **Cancel**. Escape and Cancel both close without clearing and
  return focus to the Clear trigger, or to the focusable chrome root when Clear
  has unmounted. Confirm moves focus to the composer
  (`[data-slot="agent-chat-textarea"]`), because Clear unmounts with the emptied
  thread.
- Backdrop and popup transitions are opacity-only and carry
  `motion-reduce:transition-none`.

### Accessibility the host still owns

Chrome renders structure, not a landmark. A host that presents the agent as a
region or dialog supplies its own `role`, `aria-label`, or `aria-modal` on the
wrapper it owns — as the Design System's rail/side-over/full-screen presentations
do.

## Runtime Ownership

A runtime is created by the host, owned by exactly one place, and passed
explicitly to the surface that renders it.

```tsx
const runtime = createAgentRuntime({
  getSystemPrompt: query => buildSystemPrompt(query),
  threadId: 'product-help',
  transport: new LLMService({ endpoint: '/api/chat/completions' }),
})

<AgentSidePanel
  runtime={runtime}
  title="Product help"
  welcomeMessage="Ask about this product."
/>
```

Two ownership shapes are supported:

- **Per-mount** — `useOwnedAgentRuntime(createRuntime)` builds the runtime on
  mount and disposes it on unmount, so an in-flight run cannot outlive its host.
  Use this when the conversation belongs to the surface.
- **Host-owned singleton** — a module-level `createAgentRuntime(...)` that
  survives mount/unmount. Use this when the conversation must survive closing and
  reopening the window, as OS63's Agent app does. A host-owned runtime is
  disposed by its host, never by the React tree.

Runtimes never share state implicitly. Two runtimes created from the same options
have separate stores, drafts, suggestions, and run identity.

## State Machine

`status` moves through `idle → submitted → streaming → idle`, with `error` and
`disposed` as terminal-per-run and terminal-per-instance states.

| From | Trigger | To |
|------|---------|-----|
| `idle` | `send` / `retry` accepted | `submitted` |
| `submitted` | transport `response-start` or first `text-delta` | `streaming` |
| `submitted` / `streaming` | transport `finish` | `idle` |
| `submitted` / `streaming` | `stop`, `clear`, or `dispose` | `idle` (or `disposed`) |
| `submitted` / `streaming` | transport throws | `error` |
| `error` | `retry` on the most recent failed assistant message | `submitted` |
| any | `dispose` | `disposed` |

Guarantees:

- Every state write is guarded by the active `runId`; an event from a superseded
  or aborted run is dropped instead of applied.
- Message updates target a message `id`. No lifecycle code updates by array
  position.
- `send` while a run is active rejects with `invalid-state` and preserves the
  draft.
- **`retry` only replays the newest turn.** The supplied `messageId` must be the
  last message in the transcript and must be an assistant message with
  `status: 'error'`. Retrying an older failed message rejects with
  `invalid-state`: Phase 1 has no branching or positional replay, so re-running
  an earlier turn would have to drop or reorder the turns that followed it.
  `AgentChatCore` follows the same rule and renders the retry control only on
  that most-recent failed message, so an older error row shows no dead control.
- Any command on a disposed runtime fails with `invalid-state` — synchronous
  commands throw, `send` and `retry` reject.
- Aborting keeps a partially streamed answer and marks it complete; an empty
  aborted answer is removed.

## Transport Adapter Contract

```ts
interface AgentTransport {
  stream(
    request: AgentRunRequest,
    context: { signal: AbortSignal }
  ): AsyncIterable<AgentTransportEvent>
}
```

- `request` carries `threadId`, `runId`, and the fully-built `messages` array
  (system prompt first). The runtime builds the prompt; the transport never does.
- Emit `response-start`, then zero or more `text-delta`, then `finish`. Every
  event must carry the `runId` it was issued for; events with any other `runId`
  are ignored.
- A stream that ends without `finish`, or one that finishes with no text at
  all, is reported as `invalid-response`.
- `LLMService` maps provider status codes to `rate-limited` (429),
  `unauthorized` (401/403), `timeout` (408), `network` (5xx), and
  `invalid-request` (any other 4xx). Only the first, third, and fourth are
  retryable: a 4xx means the request itself was wrong, so replaying it fails
  identically and the surface offers no retry. The provider's response body
  never reaches the public message, but it is attached as the error `cause`
  so the real reason is readable in the console.
- Throw `AgentTransportError` with an `AgentPublicError` to control the message a
  user sees. Any other thrown value becomes a generic retryable `unknown` error,
  so provider internals never reach the UI.
- Honor `context.signal`. The runtime additionally races the abort so a transport
  that ignores the signal cannot block cancellation, and calls `iterator.return()`
  so a generator's `finally` can release its reader.
- `LLMService` implements this contract and reads both Chat Completions deltas and
  Responses API `response.output_text.delta` events.

## Privacy Defaults

- State is **ephemeral**. No persistence adapter is installed and nothing is
  written to `localStorage`, `sessionStorage`, or IndexedDB by the package.
- **Discarding a transcript is host-owned.** State lives on the runtime, so it is
  discarded when the host disposes the runtime or drops its reference — not
  merely when a surface closes. A per-mount runtime
  (`useOwnedAgentRuntime`) is disposed on unmount, so closing that surface does
  discard the transcript. A host-owned runtime is not: OS63 intentionally
  retains a module-owned runtime so the conversation survives closing and
  reopening the Agent window, and it is discarded only on page reload or an
  explicit `dispose()`/`clear()`.
- No telemetry or analytics vendor is enabled, and no prompt, message, or
  response content is logged.
- Provider keys stay server-side; the transport talks to a host-owned endpoint.
- Persistence, logging, and telemetry are host decisions that require explicit
  configuration.

## Private Implementation

The following are not public API:

- `src/**/*.test.ts`
- `src/react/**/*.test.tsx`
- `src/**/*.stories.tsx`
- `src/test/**`
- Any generated chunk filename under `dist/chunk-*.js`

Consumers should import only through the package export map. Published package
code is dist-only; source files are repository implementation detail.

## Support Matrix

| Dependency | Supported |
|------------|-----------|
| React | 19 (`^19.1.0` peer, `react` and `react-dom`) — required only by `@atom63/agent-chat/react` |
| Module format | ESM only |
| Language target | ES2022 — the package's own build target (`config/tsconfig/base.json`). Consumers must support the emitted syntax; this package makes no claim about any individual app's `build.target` |
| Browsers | Evergreen browsers meeting that ES2022 baseline. The runtime uses `AbortController`, `structuredClone`, and `crypto.randomUUID`; hosts targeting older browsers must polyfill them |
| Server rendering | The runtime constructs safely, but streaming is browser-only. Mount the React surface client-side |

## API Change Rule

The package is private to this workspace: change its callers in the same pull request and keep no
compatibility code.
