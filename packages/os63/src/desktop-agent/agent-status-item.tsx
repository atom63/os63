import { Icons } from '@atom63/icons/icons'
import { Button, Popover, PopoverContent, PopoverTrigger } from '@atom63/ui-react'
import { lazy, Suspense, useRef } from 'react'
import { useOs63 } from '../provider'
import { placeAgentPointer } from './pointer'
import { selectAgentStepLabel, setAgentPanelOpen, useDesktopAgent } from './store'

const AgentPanel = lazy(() => import('./agent-panel').then(m => ({ default: m.AgentPanel })))

interface AgentStatusItemProps {
  /** A Mac has it in the menu bar, and Windows on the taskbar. */
  place: 'menu-bar' | 'taskbar'
}

/** The agent's place in the system: a button that says what it is doing, and opens its panel. */
export function AgentStatusItem({ place }: AgentStatusItemProps) {
  const { agent } = useOs63()
  const isOpen = useDesktopAgent(state => state.isPanelOpen)
  const status = useDesktopAgent(state => state.status)
  const label = useDesktopAgent(selectAgentStepLabel)
  const buttonRef = useRef<HTMLButtonElement>(null)
  if (!agent) return null

  const words = {
    asking: 'Needs your yes',
    done: '',
    failed: '',
    idle: '',
    paused: 'Paused',
    stopped: '',
    working: label || 'Starting',
  }[status]

  return (
    <Popover
      onOpenChange={(open, { reason }) => {
        // While it waits for the person, their work on the desktop leaves the way back in sight.
        const isElsewhere = reason === 'outside-press' || reason === 'focus-out'
        if (isElsewhere && (status === 'paused' || status === 'asking')) return
        // The pointer sets out from here.
        const rect = buttonRef.current?.getBoundingClientRect()
        if (open && rect && status === 'idle') {
          placeAgentPointer({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
        }
        setAgentPanelOpen(open)
      }}
      open={isOpen}
    >
      <PopoverTrigger
        render={
          <Button
            aria-label={words ? `OS63 agent, ${words}` : 'Ask OS63'}
            // The taskbar is centred, so a button that grows with its words would move every app on it.
            className={place === 'taskbar' && words ? 'w-52 justify-start' : undefined}
            data-agent-hidden
            data-agent-status={status}
            ref={buttonRef}
            size={place === 'menu-bar' ? (words ? 'xs' : 'icon-xs') : words ? 'lg' : 'icon-lg'}
            tone="neutral"
            type="button"
            variant={isOpen ? 'secondary' : 'ghost'}
          />
        }
      >
        {/* eslint-disable-next-line atom63/no-component-override -- gap: Button dims its icon and has no full-contrast option; the menu bar's icons match its text. */}
        <Icons.agentPointer aria-hidden className="size-4 opacity-100" />
        {words && <span className="max-w-56 truncate">{words}</span>}
      </PopoverTrigger>
      <PopoverContent
        align={place === 'menu-bar' ? 'end' : 'center'}
        collisionPadding={8}
        data-agent-hidden
        finalFocus={false}
        // Whoever is typing when it opens goes on typing.
        initialFocus={status === 'idle' || status === 'asking'}
        side={place === 'menu-bar' ? 'bottom' : 'top'}
      >
        <Suspense>
          <div className="gap-group flex flex-col" data-slot="agent-panel">
            <AgentPanel config={agent} />
          </div>
        </Suspense>
      </PopoverContent>
    </Popover>
  )
}
