/**
 * AgentSidePanel — docked side-rail chrome for the agent.
 *
 * The third presentation of the same engine, alongside the OS63 window
 * (`@atom63/os63/agent`) and the atom63.io action bar. This one is the
 * surface-neutral case: a titled column that fills its container, so a
 * host can drop it into a flex/grid slot for a docked rail or into an
 * overlay/sheet for narrow viewports without changing any props.
 *
 * Layout stays with the host on purpose — the package owns the panel's
 * chrome and behavior, not where the panel lives on screen.
 */

import type React from 'react'
import { cn } from '../utils'
import {
  AgentChatCore,
  type AgentChatCoreProps,
  type AgentChatPresentationProps,
} from './agent-chat-core'
import {
  AgentChrome,
  AgentChromeActions,
  AgentChromeBody,
  AgentChromeClear,
  AgentChromeClose,
  AgentChromeHeader,
  AgentChromeIdentity,
  AgentClearOverlay,
} from './agent-chrome'
import type { AgentChromeLabels } from '@atom63/agent/react'
import type { AgentRuntime } from '@atom63/agent'

export interface AgentSidePanelChromeProps {
  /** Extra classes for the panel root. */
  className?: string
  /** Host-provided idle context shown under the title. */
  context?: React.ReactNode
  /** Rendered in the header, right of the title (e.g. a model badge). */
  headerAccessory?: React.ReactNode
  /** Hide the built-in clear-history control. */
  hideClear?: boolean
  /** Override the chrome action and dialog labels. */
  labels?: Partial<AgentChromeLabels>
  /** Called when the user dismisses the panel. Omit to hide the close button. */
  onClose?: () => void
  /** Show runtime status labels in the identity row when active. */
  showRuntimeStatus?: boolean
  /**
   * Which edge the panel is docked against — decides which side gets the
   * separating border. Defaults to the right rail.
   */
  side?: 'left' | 'right'
  /** Header title. */
  title?: string
}

export type AgentSidePanelProps = AgentSidePanelChromeProps & AgentChatCoreProps

export function AgentSidePanel(props: AgentSidePanelProps) {
  const { runtime, ...chromeAndPresentation } = props

  return <AgentSidePanelView {...chromeAndPresentation} runtime={runtime} />
}

function AgentSidePanelView({
  className,
  context,
  headerAccessory,
  hideClear = false,
  labels,
  onClose,
  showRuntimeStatus = false,
  side = 'right',
  title = 'Ask AI',
  runtime,
  ...coreProps
}: AgentSidePanelChromeProps & AgentChatPresentationProps & { runtime: AgentRuntime }) {
  return (
    <div
      className={cn(
        'bg-background relative flex h-full min-h-0 min-w-0 flex-col',
        side === 'right' ? 'border-border border-s' : 'border-border border-e',
        className
      )}
      data-slot="agent-side-panel"
    >
      <AgentChrome labels={labels} runtime={runtime}>
        <AgentChromeHeader>
          <AgentChromeIdentity
            context={context}
            showRuntimeStatus={showRuntimeStatus}
            title={title}
          />
          <AgentChromeActions>
            {headerAccessory}
            {!hideClear && <AgentChromeClear />}
            {onClose && <AgentChromeClose onClose={onClose} />}
          </AgentChromeActions>
        </AgentChromeHeader>
        <AgentChromeBody>
          <AgentChatCore {...coreProps} runtime={runtime} />
        </AgentChromeBody>
        <AgentClearOverlay />
      </AgentChrome>
    </div>
  )
}
