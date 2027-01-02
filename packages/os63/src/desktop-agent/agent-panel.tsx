import {
  Button,
  ChatApproval,
  ChatComposer,
  ChatStatus,
  ChatStep,
  ChatSteps,
  ChatSuggestions,
  PopoverTitle,
  ScrollArea,
} from '@atom63/ui-react'
import { useOs63 } from '../provider'
import { inferOsSystemId } from '../windowing'
import { answerAgent, dismissAgent, putAgentBack, resumeAgent, startAgent, stopAgent } from './run'
import { selectAgentStepLabel, selectIsAgentBusy, useDesktopAgent } from './store'
import type { AgentTask, DesktopAgentConfig } from './types'

const ENDINGS = { done: 'Done', failed: 'It could not finish', stopped: 'Stopped' } as const

function Ask({ config }: { config: DesktopAgentConfig }) {
  const { system, uiTheme } = useOs63()
  const start = (request: string, task: AgentTask) =>
    void startAgent({ config, request, system: inferOsSystemId(system, uiTheme), task })

  return (
    <>
      <div className="gap-tight flex flex-col">
        <PopoverTitle>Ask OS63</PopoverTitle>
        <p className="text-muted-foreground text-sm">
          It works this desktop in front of you. Press or type anything to take over.
        </p>
      </div>
      <ChatSuggestions
        onSelect={title => {
          const suggestion = config.suggestions.find(entry => entry.title === title)
          if (suggestion) start(title, suggestion.run)
        }}
        size="sm"
        suggestions={config.suggestions.map(({ title }) => title)}
      />
      {(config.think || config.thinkNote) && (
        <div className="gap-item flex flex-col">
          {config.think && (
            <ChatComposer
              label="Ask OS63"
              onSubmit={request => {
                if (request.trim() && config.think) start(request, config.think(request))
              }}
              placeholder="Or say it in your own words"
              size="sm"
            />
          )}
          {config.thinkNote && <p className="text-muted-foreground text-xs">{config.thinkNote}</p>}
        </div>
      )}
    </>
  )
}

function Status() {
  const label = useDesktopAgent(selectAgentStepLabel)
  const startedAt = useDesktopAgent(state => state.startedAt) ?? undefined
  const status = useDesktopAgent(state => state.status)

  if (status === 'working') {
    return (
      <>
        <ChatStatus size="sm" startedAt={startedAt}>
          {label || 'Starting'}
        </ChatStatus>
        <Actions>
          <Button onClick={stopAgent} size="sm" type="button">
            Stop
          </Button>
        </Actions>
      </>
    )
  }
  return (
    <>
      <ChatStatus size="sm" status="waiting">
        Paused. The desktop is yours.
      </ChatStatus>
      <Actions>
        <Button onClick={stopAgent} size="sm" tone="muted" type="button" variant="ghost">
          Stop
        </Button>
        <Button onClick={resumeAgent} size="sm" type="button">
          Carry on
        </Button>
      </Actions>
    </>
  )
}

const Actions = ({ children }: { children: React.ReactNode }) => (
  <div className="gap-item flex items-center justify-end">{children}</div>
)

function Steps() {
  const isBusy = useDesktopAgent(selectIsAgentBusy)
  const steps = useDesktopAgent(state => state.steps)
  const isWorking = useDesktopAgent(state => state.status === 'working')
  if (steps.length === 0) return null
  return (
    <ScrollArea className="-mx-1 max-h-60 px-1">
      <ChatSteps
        // Open while there is something to follow, and out of the way of the result after it.
        defaultOpen={isBusy}
        key={String(isBusy)}
        label={`${steps.length} ${steps.length === 1 ? 'step' : 'steps'}`}
        running={isWorking}
        size="sm"
      >
        {steps.map(({ id, label, status }) => (
          <ChatStep key={id} status={status}>
            {label}
          </ChatStep>
        ))}
      </ChatSteps>
    </ScrollArea>
  )
}

/** Everything about the agent in one place: what to ask, what it is doing, its questions and its result. */
export function AgentPanel({ config }: { config: DesktopAgentConfig }) {
  const { canPutBack, question, request, result, status } = useDesktopAgent()

  if (status === 'idle') return <Ask config={config} />

  return (
    <>
      <PopoverTitle>{request}</PopoverTitle>
      {question ? (
        <ChatApproval
          onAllow={() => answerAgent(true)}
          onDeny={() => answerAgent(false)}
          size="sm"
          title={question}
        />
      ) : (
        <>
          {status === 'done' || status === 'failed' || status === 'stopped' ? (
            <p className="text-sm" role="status">
              {status === 'done'
                ? result
                : `${[ENDINGS[status], result].filter(Boolean).join('. ')}.`}
            </p>
          ) : null}
          <Steps />
          {status === 'working' || status === 'paused' ? (
            <Status />
          ) : (
            <Actions>
              {canPutBack && (
                <Button
                  onClick={() => void putAgentBack()}
                  size="sm"
                  tone="muted"
                  type="button"
                  variant="ghost"
                >
                  Put it back
                </Button>
              )}
              <Button onClick={dismissAgent} size="sm" type="button">
                {canPutBack ? 'Keep it' : 'Close'}
              </Button>
            </Actions>
          )}
        </>
      )}
    </>
  )
}
